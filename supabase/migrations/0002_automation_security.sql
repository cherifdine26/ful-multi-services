-- FUL MULTI SERVICES — Automatisations, notes internes, audit, statistiques

-- Notes internes : table séparée, visible UNIQUEMENT du personnel
alter table cases drop column if exists internal_notes;
create table case_notes (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references cases(id) on delete cascade,
  author_id uuid references profiles(id),
  note text not null,
  created_at timestamptz not null default now()
);
alter table case_notes enable row level security;
create policy cn_staff on case_notes for all
  using (is_admin() or exists (select 1 from cases c where c.id = case_id and c.assigned_to = auth.uid()) or has_perm('cases.read_all'))
  with check (is_staff());

-- Journalisation
create or replace function log_action(p_action text, p_type text, p_id text, p_details jsonb default '{}')
returns void language sql security definer set search_path = public as $$
  insert into audit_logs(actor_id, action, object_type, object_id, details)
  values (auth.uid(), p_action, p_type, p_id, p_details);
$$;

-- Nouvelle demande -> dossier + historique + notifications (dédupliquées)
create or replace function on_request_created() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_case cases; v_adm record;
begin
  insert into cases(request_id, client_id, kind, status)
  values (new.id, new.client_id, new.kind, 'Demande reçue') returning * into v_case;
  insert into case_history(case_id, status, actor_id) values (v_case.id, 'Demande reçue', new.client_id);
  update requests set status = 'Demande reçue' where id = new.id;
  insert into notifications(user_id, title, body, dedupe_key)
  values (new.client_id, 'Demande reçue', 'Votre dossier ' || v_case.reference || ' a été enregistré. Nous reviendrons vers vous.', 'req-client-' || new.id);
  for v_adm in select id from profiles where role = 'admin' and is_active loop
    insert into notifications(user_id, title, body, dedupe_key)
    values (v_adm.id, 'Nouvelle demande (' || new.kind || ')', 'Dossier ' || v_case.reference, 'req-admin-' || new.id || '-' || v_adm.id);
  end loop;
  return new;
end $$;
create trigger trg_request_created after insert on requests
  for each row execute function on_request_created();

-- Changement de statut -> historique + notification client + audit
create or replace function on_case_status_changed() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_final boolean; v_h bigint;
begin
  if new.status is distinct from old.status then
    insert into case_history(case_id, status, actor_id) values (new.id, new.status, auth.uid()) returning id into v_h;
    update requests set status = new.status where id = new.request_id;
    select coalesce(bool_or(is_final), false) into v_final from case_statuses where label = new.status;
    if v_final then new.closed_at := now(); end if;
    insert into notifications(user_id, title, body, dedupe_key)
    values (new.client_id, 'Mise à jour de votre dossier', new.reference || ' : ' || new.status, 'case-status-' || v_h);
    perform log_action('case.status', 'case', new.id::text, jsonb_build_object('from', old.status, 'to', new.status));
  end if;
  if new.assigned_to is distinct from old.assigned_to then
    perform log_action('case.assign', 'case', new.id::text, jsonb_build_object('to', new.assigned_to));
  end if;
  return new;
end $$;
create trigger trg_case_status before update on cases
  for each row execute function on_case_status_changed();

-- Rendez-vous : notification client à chaque décision
create or replace function on_appointment_changed() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and (new.status is distinct from old.status or new.starts_at is distinct from old.starts_at) then
    insert into notifications(user_id, title, body, dedupe_key)
    values (new.client_id, 'Rendez-vous : ' || new.status,
      'Le ' || to_char(new.starts_at at time zone 'Africa/Porto-Novo', 'DD/MM/YYYY à HH24:MI'),
      'appt-' || new.id || '-' || new.status || '-' || extract(epoch from new.starts_at)::bigint);
    perform log_action('appointment.update', 'appointment', new.id::text, jsonb_build_object('status', new.status));
  end if;
  return new;
end $$;
create trigger trg_appt_changed after update on appointments
  for each row execute function on_appointment_changed();

-- Paiement enregistré : confirmation (jamais "confirme" côté client : RLS réserve l'écriture au personnel autorisé)
create or replace function on_payment_recorded() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.amount_paid > 0 and (tg_op = 'INSERT' or new.amount_paid is distinct from old.amount_paid) then
    insert into notifications(user_id, title, body, dedupe_key)
    values (new.client_id, 'Paiement enregistré',
      new.amount_paid::text || ' ' || new.currency || ' enregistrés (réf. ' || coalesce(new.reference,'-') || ')',
      'pay-' || new.id || '-' || new.amount_paid::text);
    perform log_action('payment.record', 'payment', new.id::text, jsonb_build_object('amount', new.amount_paid, 'source', new.source));
  end if;
  return new;
end $$;
create trigger trg_payment after insert or update on payments
  for each row execute function on_payment_recorded();

-- Audit des changements de rôle
create or replace function on_role_changed() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role or new.is_active is distinct from old.is_active then
    perform log_action('profile.role', 'profile', new.id::text, jsonb_build_object('role', new.role, 'active', new.is_active));
  end if;
  return new;
end $$;
create trigger trg_role_changed after update on profiles
  for each row execute function on_role_changed();

-- Désactiver un compte : bloque l'accès aux données (les policies exigent is_active pour le personnel ;
-- pour les clients, voir is_client_active ci-dessous)
create or replace function is_client_active() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_active from profiles where id = auth.uid()), false);
$$;
drop policy if exists r_client_insert on requests;
create policy r_client_insert on requests for insert with check (client_id = auth.uid() and is_client_active());
drop policy if exists a_insert on appointments;
create policy a_insert on appointments for insert with check (client_id = auth.uid() and status = 'en_attente' and is_client_active());

-- Statistiques du tableau de bord (personnel uniquement)
create or replace function admin_stats() returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not is_staff() then raise exception 'Accès refusé'; end if;
  return jsonb_build_object(
    'clients', (select count(*) from profiles where role = 'client'),
    'new_requests', (select count(*) from cases where status = 'Demande reçue'),
    'open_cases', (select count(*) from cases where closed_at is null),
    'closed_cases', (select count(*) from cases where closed_at is not null),
    'upcoming_appointments', (select count(*) from appointments where starts_at >= now() and status in ('en_attente','accepte','reprogramme')),
    'payments_received', (select coalesce(sum(amount_paid),0) from payments where has_perm('finance.read')),
    'balance_pending', (select coalesce(sum(greatest(amount_due - amount_paid,0)),0) from payments where has_perm('finance.read')),
    'expenses', (select coalesce(sum(amount),0) from expenses where has_perm('finance.read'))
  );
end $$;

-- Stockage : mêmes règles pour employés affectés, taille et types limités
update storage.buckets set file_size_limit = 10485760,
  allowed_mime_types = array['application/pdf','image/jpeg','image/png','image/webp']
  where id = 'case-documents';
create policy "docs staff read" on storage.objects for select using (
  bucket_id = 'case-documents' and exists (
    select 1 from cases c where c.id::text = (storage.foldername(name))[2] and c.assigned_to = auth.uid()));

-- Rappels de rendez-vous (appelé par n8n ou pg_cron ; clé de déduplication => pas de doublon)
create or replace function send_appointment_reminders() returns int
language plpgsql security definer set search_path = public as $$
declare n int := 0; a record;
begin
  for a in select * from appointments where status = 'accepte' and starts_at between now() and now() + interval '24 hours' loop
    insert into notifications(user_id, title, body, dedupe_key)
    values (a.client_id, 'Rappel de rendez-vous', 'Rendez-vous le ' || to_char(a.starts_at at time zone 'Africa/Porto-Novo', 'DD/MM/YYYY à HH24:MI'), 'remind-' || a.id || '-' || extract(epoch from a.starts_at)::bigint)
    on conflict (dedupe_key) do nothing;
    if found then n := n + 1; end if;
  end loop;
  return n;
end $$;
revoke execute on function send_appointment_reminders() from anon, authenticated;

-- Médias du catalogue (photos de logements/véhicules/actualités) : lecture publique, écriture admin
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('catalogue','catalogue', true, 5242880, array['image/jpeg','image/png','image/webp'])
  on conflict do nothing;
create policy "catalogue admin write" on storage.objects for insert with check (bucket_id = 'catalogue' and is_admin());
create policy "catalogue admin delete" on storage.objects for delete using (bucket_id = 'catalogue' and is_admin());

-- Correctif : permettre l'amorçage du 1er admin (éditeur SQL / service_role : auth.uid() est nul).
-- Un utilisateur connecté (uid non nul) reste bloqué s'il n'est pas admin.
create or replace function protect_profile_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not is_admin() then
    new.role := old.role; new.permissions := old.permissions; new.is_active := old.is_active;
  end if;
  return new;
end $$;
