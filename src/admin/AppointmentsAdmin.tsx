import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useQuery } from '../lib/hooks'
import { dateFr } from '../lib/types'
import { Spinner, ErrorBox, Empty, Title } from '../components/ui'

export default function AppointmentsAdmin() {
  const q = useQuery(() => supabase.from('appointments').select('*,client:profiles!appointments_client_id_fkey(full_name,phone)').order('starts_at', { ascending: false }).limit(200))
  const [re, setRe] = useState<Record<string, string>>({}); const [msg, setMsg] = useState('')
  async function set(id: string, patch: any) { const { error } = await supabase.from('appointments').update(patch).eq('id', id); setMsg(error ? error.message : 'Mis à jour (client notifié).'); q.reload() }
  return (<div><Title>Rendez-vous</Title>{msg && <p className="card mb-3 text-sm" role="status">{msg}</p>}
    {q.loading ? <Spinner /> : q.error ? <ErrorBox msg={q.error} retry={q.reload} /> : !q.data?.length ? <Empty>Aucun rendez-vous.</Empty> :
      <div className="space-y-3">{(q.data as any[]).map(a => <div key={a.id} className="card space-y-2"><div className="flex justify-between"><b>{dateFr(a.starts_at)}</b><span className="badge">{a.status}</span></div>
        <p className="text-sm">{a.client?.full_name} {a.client?.phone} · {a.mode}<br />{a.reason}</p>
        <div className="flex flex-wrap gap-2"><button className="btn-or" onClick={() => set(a.id, { status: 'accepte' })}>Accepter</button><button className="btn-ghost" onClick={() => set(a.id, { status: 'refuse' })}>Refuser</button><button className="btn-ghost" onClick={() => confirm('Annuler ?') && set(a.id, { status: 'annule' })}>Annuler</button></div>
        <div className="flex gap-2"><input type="datetime-local" className="input" value={re[a.id] || ''} onChange={e => setRe({ ...re, [a.id]: e.target.value })} aria-label="Nouvelle date" /><button className="btn" disabled={!re[a.id]} onClick={() => set(a.id, { starts_at: new Date(re[a.id]).toISOString(), status: 'reprogramme' })}>Reprogrammer</button></div></div>)}</div>}</div>)
}
