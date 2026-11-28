import { describe, it, expect, beforeAll } from 'vitest'
import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'fs'

const db = new PGlite()
const A = '00000000-0000-0000-0000-00000000000a', B = '00000000-0000-0000-0000-00000000000b'
const ADM = '00000000-0000-0000-0000-0000000000ad', EMP = '00000000-0000-0000-0000-0000000000e1'
async function as(uid: string | null, sql: string, params: any[] = []) {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub','${uid ?? ''}',false); set role ${uid ? 'authenticated' : 'anon'};`)
  try { return { rows: (await db.query(sql, params)).rows as any[], err: '' } } catch (e: any) { return { rows: [] as any[], err: String(e.message) } }
  finally { await db.exec('reset role') }
}

beforeAll(async () => {
  // Simulation minimale de l'environnement Supabase (schémas auth/storage)
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    create schema auth; create schema storage;
    create table auth.users(id uuid primary key, email text, raw_user_meta_data jsonb default '{}');
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid $$;
    create table storage.buckets(id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects(id uuid default gen_random_uuid(), bucket_id text, name text, owner uuid);
    create function storage.foldername(name text) returns text[] language sql as $$ select string_to_array(name,'/') $$;
    alter table storage.objects enable row level security;`)
  for (const f of ['0001_schema.sql', '0002_automation_security.sql', '0003_car_requests.sql']) await db.exec(readFileSync(`supabase/migrations/${f}`, 'utf8'))
  await db.exec(`grant usage on schema public, auth, storage to anon, authenticated;
    grant all on all tables in schema public to authenticated; grant select on all tables in schema public to anon;
    grant all on all sequences in schema public to authenticated; grant execute on all functions in schema public to anon, authenticated;
    grant select on all tables in schema storage to authenticated;`)
  for (const [id, em] of [[A, 'a@x.bj'], [B, 'b@x.bj'], [ADM, 'adm@x.bj'], [EMP, 'emp@x.bj']]) await db.query(`insert into auth.users(id,email,raw_user_meta_data) values ($1,$2,'{"full_name":"U"}')`, [id, em])
  await db.exec(`update profiles set role='admin' where id='${ADM}'; update profiles set role='employee' where id='${EMP}';`)
})

describe('Sécurité RLS', () => {
  it('une personne non connectée peut déposer une demande de voiture sans lire les demandes', async () => {
    const r = await as(null, `insert into car_requests(nom,whatsapp,date_debut,date_fin,type_voiture,lieu,permis)
      values ('Client public','+229 50 00 00 00','2026-12-01','2026-12-03','SUV','Cotonou','PERMIS-123')`)
    expect(r.err).toBe('')
    expect((await as(null, 'select * from car_requests')).rows.length).toBe(0)
    const adminRead = await as(ADM, 'select nom,statut from car_requests')
    expect(adminRead.rows[0].nom).toBe('Client public')
    expect(adminRead.rows[0].statut).toBe('nouveau')
  })
  it('une demande publique ne peut pas choisir un autre statut', async () => {
    const r = await as(null, `insert into car_requests(nom,whatsapp,date_debut,date_fin,type_voiture,lieu,permis,statut)
      values ('Client public','+229 50 00 00 00','2026-12-01','2026-12-03','SUV','Cotonou','PERMIS-123','validée')`)
    expect(r.err).toMatch(/permission denied|row-level security/)
  })
  it('le profil est créé automatiquement avec le rôle client', async () => {
    const r = await as(A, 'select role from profiles where id = auth.uid()'); expect(r.rows[0].role).toBe('client') })
  it('un client crée une demande : dossier + notifications automatiques', async () => {
    const r = await as(A, `insert into requests(client_id,kind,form_data) values ('${A}','visa','{"pays":"France"}') returning id`); expect(r.err).toBe('')
    const c = await as(A, 'select reference,status from cases'); expect(c.rows.length).toBe(1); expect(c.rows[0].reference).toMatch(/^FUL-\d{4}-\d{6}$/); expect(c.rows[0].status).toBe('Demande reçue')
    const n = await as(ADM, `select count(*)::int n from notifications where user_id='${ADM}'`); expect(n.rows[0].n).toBe(1) })
  it('un client ne peut PAS créer une demande au nom d\u2019un autre', async () => {
    const r = await as(A, `insert into requests(client_id,kind) values ('${B}','visa')`); expect(r.err).toMatch(/row-level security/) })
  it('un autre client ne voit AUCUN dossier ni demande de A', async () => {
    expect((await as(B, 'select * from cases')).rows.length).toBe(0); expect((await as(B, 'select * from requests')).rows.length).toBe(0) })
  it('un client ne peut pas modifier un dossier ni son statut', async () => {
    const r = await as(A, `update cases set status='Terminé' returning id`); expect(r.rows.length).toBe(0) })
  it('un client ne peut pas se promouvoir admin', async () => {
    await as(A, `update profiles set role='admin', is_active=true where id='${A}'`)
    expect((await as(A, 'select role from profiles where id=auth.uid()')).rows[0].role).toBe('client') })
  it('un client ne voit pas les profils des autres', async () => {
    expect((await as(A, 'select id from profiles')).rows.length).toBe(1) })
  it('les notes internes sont invisibles pour le client', async () => {
    const c = (await as(ADM, 'select id from cases')).rows[0].id
    expect((await as(ADM, `insert into case_notes(case_id,note) values ('${c}','secret') returning id`)).err).toBe('')
    expect((await as(A, 'select * from case_notes')).rows.length).toBe(0) })
  it('le changement de statut crée historique + notification client sans doublon', async () => {
    const c = (await as(ADM, 'select id from cases')).rows[0].id
    await as(ADM, `update cases set status='Dossier en traitement' where id='${c}'`)
    expect((await as(A, `select count(*)::int n from case_history`)).rows[0].n).toBe(2)
    expect((await as(A, `select count(*)::int n from notifications where title like 'Mise à jour%'`)).rows[0].n).toBe(1) })
  it('clôture : statut final => closed_at renseigné', async () => {
    const c = (await as(ADM, 'select id from cases')).rows[0].id
    await as(ADM, `update cases set status='Terminé' where id='${c}'`)
    expect((await as(ADM, 'select closed_at from cases')).rows[0].closed_at).not.toBeNull() })
  it('un employé non affecté ne voit pas le dossier ; affecté, il le voit', async () => {
    expect((await as(EMP, 'select * from cases')).rows.length).toBe(0)
    await as(ADM, `update cases set assigned_to='${EMP}'`); expect((await as(EMP, 'select * from cases')).rows.length).toBe(1) })
  it('un employé ne peut pas créer d\u2019admin', async () => {
    await as(EMP, `update profiles set role='admin' where id='${EMP}'`); expect((await as(ADM, `select role from profiles where id='${EMP}'`)).rows[0].role).toBe('employee') })
  it('paiements : un client ne peut pas en créer, il voit seulement les siens', async () => {
    const c = (await as(ADM, 'select id from cases')).rows[0].id
    expect((await as(A, `insert into payments(client_id,case_id,amount_paid,status) values ('${A}','${c}',1000,'confirme')`)).err).toMatch(/row-level security/)
    expect((await as(ADM, `insert into payments(client_id,case_id,amount_due,amount_paid,status,method) values ('${A}','${c}',50000,20000,'partiel','Espèces') returning id`)).err).toBe('')
    expect((await as(A, 'select * from payments')).rows.length).toBe(1); expect((await as(B, 'select * from payments')).rows.length).toBe(0) })
  it('un employé sans permission finance ne voit pas les paiements ni les stats financières', async () => {
    expect((await as(EMP, 'select * from payments')).rows.length).toBe(0)
    expect((await as(EMP, 'select admin_stats() s')).rows[0].s.payments_received).toBe(0)
    expect(Number((await as(ADM, 'select admin_stats() s')).rows[0].s.payments_received)).toBe(20000) })
  it('un client ne peut pas appeler les statistiques admin ni le journal d\u2019audit', async () => {
    expect((await as(A, 'select admin_stats()')).err).toMatch(/refusé/); expect((await as(A, 'select * from audit_logs')).rows.length).toBe(0)
    expect((await as(ADM, 'select * from audit_logs')).rows.length).toBeGreaterThan(0) })
  it('contenu public : seuls les logements publiés sont visibles de l\u2019anonyme', async () => {
    await as(ADM, `insert into properties(reference,is_active) values ('Brouillon',false),('Publié',true)`)
    const r = await as(null, 'select reference from properties'); expect(r.rows.map(x => x.reference)).toEqual(['Publié']) })
  it('un client désactivé ne peut plus envoyer de demande', async () => {
    await as(ADM, `update profiles set is_active=false where id='${B}'`)
    expect((await as(B, `insert into requests(client_id,kind) values ('${B}','visa')`)).err).toMatch(/row-level security/) })
  it('rappels de rendez-vous sans doublon', async () => {
    await db.exec(`insert into appointments(client_id,starts_at,mode,status) values ('${A}', now() + interval '3 hours','agence','accepte')`)
    const a = await db.query(`select send_appointment_reminders() n`); const b = await db.query(`select send_appointment_reminders() n`)
    expect((a.rows[0] as any).n).toBe(1); expect((b.rows[0] as any).n).toBe(0) })
})
