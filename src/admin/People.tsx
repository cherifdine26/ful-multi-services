import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useQuery } from '../lib/hooks'
import { dateFr, isEmail } from '../lib/types'
import { Spinner, ErrorBox, Title } from '../components/ui'

async function createUser(body: { email: string; password: string; full_name: string; phone?: string; role: string }) {
  const { data, error } = await supabase.functions.invoke('admin-create-user', { body })
  return error || data?.error ? (data?.error || error?.message || 'Erreur') : ''
}
function NewUser({ role, done }: { role: 'client' | 'employee'; done: () => void }) {
  const [f, setF] = useState({ full_name: '', email: '', phone: '', password: '' }); const [msg, setMsg] = useState(''); const [open, setOpen] = useState(false)
  async function go(e: React.FormEvent) {
    e.preventDefault(); if (!f.full_name.trim() || !isEmail(f.email) || f.password.length < 8) return setMsg('Nom, e-mail valide et mot de passe (8+) requis.')
    const err = await createUser({ ...f, role }); setMsg(err || 'Compte créé. Transmettez le mot de passe provisoire de façon sécurisée.'); if (!err) { setF({ full_name: '', email: '', phone: '', password: '' }); done() }
  }
  if (!open) return <button className="btn-or w-full mb-3" onClick={() => setOpen(true)}>+ Ajouter {role === 'client' ? 'un client' : 'un employé'}</button>
  return (<form onSubmit={go} className="card space-y-2 mb-3"><input className="input" placeholder="Nom complet" value={f.full_name} onChange={e => setF({ ...f, full_name: e.target.value })} />
    <input className="input" placeholder="E-mail" type="email" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /><input className="input" placeholder="Téléphone" value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} />
    <input className="input" placeholder="Mot de passe provisoire (8+)" type="text" value={f.password} onChange={e => setF({ ...f, password: e.target.value })} /><button className="btn w-full">Créer</button>{msg && <p className="text-sm" role="status">{msg}</p>}</form>)
}

export function Clients() {
  const [txt, setTxt] = useState(''); const [act, setAct] = useState('')
  const q = useQuery(() => supabase.from('profiles').select('*').eq('role', 'client').order('created_at', { ascending: false }).limit(500))
  const rows = ((q.data as any[]) || []).filter(p => (!act || String(p.is_active) === act) && (!txt || ((p.full_name || '') + (p.email || '') + (p.phone || '')).toLowerCase().includes(txt.toLowerCase())))
  async function toggle(p: any) { if (confirm(p.is_active ? 'Désactiver ce compte ?' : 'Réactiver ce compte ?')) { await supabase.from('profiles').update({ is_active: !p.is_active }).eq('id', p.id); q.reload() } }
  async function edit(p: any) { const n = prompt('Nom', p.full_name || ''); if (n === null) return; const t = prompt('Téléphone', p.phone || ''); await supabase.from('profiles').update({ full_name: n, phone: t }).eq('id', p.id); q.reload() }
  return (<div><Title>Clients</Title><NewUser role="client" done={q.reload} />
    <div className="grid grid-cols-2 gap-2 mb-3"><input className="input" placeholder="Rechercher" value={txt} onChange={e => setTxt(e.target.value)} /><select className="input" value={act} onChange={e => setAct(e.target.value)}><option value="">Tous</option><option value="true">Actifs</option><option value="false">Désactivés</option></select></div>
    {q.loading ? <Spinner /> : q.error ? <ErrorBox msg={q.error} /> : <div className="space-y-2">{rows.map(p => <div key={p.id} className="card text-sm"><div className="flex justify-between"><b>{p.full_name || '—'}</b>{!p.is_active && <span className="badge">désactivé</span>}</div>
      <p>{p.email} · {p.phone || 'pas de téléphone'}</p><p className="text-xs text-nuit/50">Inscrit le {dateFr(p.created_at)}</p>
      <div className="flex gap-2 mt-2"><button className="btn-ghost flex-1" onClick={() => edit(p)}>Modifier</button><button className="btn-ghost flex-1" onClick={() => toggle(p)}>{p.is_active ? 'Désactiver' : 'Réactiver'}</button></div></div>)}</div>}</div>)
}

const PERMS: [string, string][] = [['cases.read_all', 'Voir tous les dossiers'], ['cases.write', 'Modifier tous les dossiers'], ['cases.assign', 'Affecter les dossiers'], ['clients.read', 'Voir les clients'], ['finance.read', 'Voir la finance'], ['finance.write', 'Saisir la finance']]
export function Staff() {
  const q = useQuery(() => supabase.from('profiles').select('*').in('role', ['employee', 'admin']).order('full_name'))
  const cnt = useQuery(() => supabase.from('cases').select('assigned_to').is('closed_at', null).not('assigned_to', 'is', null))
  const [email, setEmail] = useState(''); const [msg, setMsg] = useState('')
  async function patch(id: string, p: any) { const { error } = await supabase.from('profiles').update(p).eq('id', id); setMsg(error ? error.message : 'Enregistré.'); q.reload() }
  async function promote() {
    const { data } = await supabase.from('profiles').select('id').eq('email', email.trim().toLowerCase()).maybeSingle()
    if (!data) return setMsg('Aucun compte avec cet e-mail (le client doit d’abord s’inscrire).')
    await patch(data.id, { role: 'employee' }); setEmail('')
  }
  const n = (id: string) => ((cnt.data as any[]) || []).filter(x => x.assigned_to === id).length
  return (<div><Title sub="Un employé ne voit que ce que ses permissions autorisent.">Employés</Title><NewUser role="employee" done={q.reload} />
    <div className="card flex gap-2 mb-3"><input className="input" placeholder="Promouvoir un client (e-mail)" value={email} onChange={e => setEmail(e.target.value)} /><button className="btn" onClick={promote}>OK</button></div>
    {msg && <p className="text-sm mb-2" role="status">{msg}</p>}
    {q.loading ? <Spinner /> : <div className="space-y-3">{((q.data as any[]) || []).map(p => <div key={p.id} className="card text-sm space-y-2"><div className="flex justify-between"><b>{p.full_name || p.email}</b><span className="badge">{p.role}</span></div>
      <p className="text-xs text-nuit/60">{p.email} · {n(p.id)} dossier(s) en cours</p>
      {p.role === 'employee' && <><div className="grid grid-cols-1 gap-1">{PERMS.map(([k, l]) => <label key={k} className="flex gap-2 items-center"><input type="checkbox" checked={p.permissions.includes(k)} onChange={e => patch(p.id, { permissions: e.target.checked ? [...p.permissions, k] : p.permissions.filter((x: string) => x !== k) })} />{l}</label>)}</div>
        <div className="flex gap-2"><button className="btn-ghost flex-1" onClick={() => patch(p.id, { is_active: !p.is_active })}>{p.is_active ? 'Désactiver' : 'Réactiver'}</button><button className="btn-ghost flex-1" onClick={() => confirm('Retirer les accès employé ?') && patch(p.id, { role: 'client', permissions: [] })}>Rétrograder</button></div></>}</div>)}</div>}</div>)
}
