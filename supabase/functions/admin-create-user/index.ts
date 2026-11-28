// Edge Function : création d'un compte client/employé PAR UN ADMIN.
// La clé service_role reste côté serveur (variable d'environnement fournie par Supabase).
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' }
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const url = Deno.env.get('SUPABASE_URL')!, anon = Deno.env.get('SUPABASE_ANON_KEY')!, service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const caller = createClient(url, anon, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } })
  const { data: u } = await caller.auth.getUser()
  if (!u.user) return json({ error: 'Non authentifié' }, 401)
  const { data: me } = await caller.from('profiles').select('role,is_active').eq('id', u.user.id).maybeSingle()
  if (!me || me.role !== 'admin' || !me.is_active) return json({ error: 'Accès refusé' }, 403)

  const b = await req.json().catch(() => ({}))
  const email = String(b.email || '').trim().toLowerCase(), pw = String(b.password || ''), role = b.role === 'employee' ? 'employee' : 'client'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || pw.length < 8) return json({ error: 'E-mail ou mot de passe invalide' }, 400)
  const admin = createClient(url, service)
  const { data, error } = await admin.auth.admin.createUser({ email, password: pw, email_confirm: true, user_metadata: { full_name: String(b.full_name || '').slice(0, 120) } })
  if (error || !data.user) return json({ error: error?.message || 'Échec' }, 400)
  await admin.from('profiles').update({ role, phone: b.phone ? String(b.phone).slice(0, 25) : null }).eq('id', data.user.id)
  await admin.from('audit_logs').insert({ actor_id: u.user.id, action: 'user.create', object_type: 'profile', object_id: data.user.id, details: { role } })
  return json({ ok: true, id: data.user.id })
})
