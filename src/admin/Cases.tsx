import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useQuery } from '../lib/hooks'
import { KINDS, dateFr, fcfa } from '../lib/types'
import { Spinner, ErrorBox, Empty, Title } from '../components/ui'

export function CasesAdmin() {
  const [st, setSt] = useState(''); const [k, setK] = useState(''); const [txt, setTxt] = useState('')
  const q = useQuery(() => supabase.from('cases').select('id,reference,kind,status,created_at,client:profiles!cases_client_id_fkey(full_name,phone),agent:profiles!cases_assigned_to_fkey(full_name)').order('created_at', { ascending: false }).limit(300))
  const rows = ((q.data as any[]) || []).filter(c => (!st || c.status === st) && (!k || c.kind === k) && (!txt || (c.reference + ' ' + (c.client?.full_name || '')).toLowerCase().includes(txt.toLowerCase())))
  const sts = Array.from(new Set(((q.data as any[]) || []).map(c => c.status)))
  return (<div><Title>Dossiers</Title>
    <div className="grid grid-cols-3 gap-2 mb-3"><input className="input" placeholder="Rechercher" value={txt} onChange={e => setTxt(e.target.value)} />
      <select className="input" value={st} onChange={e => setSt(e.target.value)}><option value="">Statut</option>{sts.map(s => <option key={s}>{s}</option>)}</select>
      <select className="input" value={k} onChange={e => setK(e.target.value)}><option value="">Type</option>{Object.entries(KINDS).map(([a, b]) => <option key={a} value={a}>{b}</option>)}</select></div>
    {q.loading ? <Spinner /> : q.error ? <ErrorBox msg={q.error} retry={q.reload} /> : !rows.length ? <Empty>Aucun dossier.</Empty> :
      <div className="space-y-2">{rows.map(c => <Link key={c.id} to={c.id} className="card block"><div className="flex justify-between"><b>{c.reference}</b><span className="badge">{c.status}</span></div>
        <p className="text-sm">{KINDS[c.kind]} · {c.client?.full_name || 'Client'} {c.client?.phone || ''}</p><p className="text-xs text-nuit/60">Responsable : {c.agent?.full_name || 'non affecté'} · {dateFr(c.created_at)}</p></Link>)}</div>}</div>)
}

export function CaseAdmin() {
  const { id } = useParams(); const { session, profile } = useAuth(); const admin = profile?.role === 'admin'
  const c = useQuery(() => supabase.from('cases').select('*,client:profiles!cases_client_id_fkey(id,full_name,phone,email),request:requests(form_data)').eq('id', id!).maybeSingle(), [id])
  const sts = useQuery(() => supabase.from('case_statuses').select('label').order('sort_order'))
  const staff = useQuery(() => supabase.from('profiles').select('id,full_name,role').in('role', ['admin', 'employee']).eq('is_active', true))
  const notes = useQuery(() => supabase.from('case_notes').select('*').eq('case_id', id!).order('created_at', { ascending: false }), [id])
  const docs = useQuery(() => supabase.from('case_documents').select('*').eq('case_id', id!), [id])
  const pays = useQuery(() => supabase.from('payments').select('*').eq('case_id', id!), [id])
  const [note, setNote] = useState(''); const [msg, setMsg] = useState(''); const [req, setReq] = useState('')
  if (c.loading) return <Spinner />; if (c.error || !c.data) return <ErrorBox msg={c.error || 'Introuvable'} />
  const cs: any = c.data
  async function upd(patch: any, ok: string) { const { error } = await supabase.from('cases').update(patch).eq('id', id!); setMsg(error ? error.message : ok); c.reload() }
  async function addNote() { if (!note.trim()) return; await supabase.from('case_notes').insert({ case_id: id, author_id: session!.user.id, note: note.trim() }); setNote(''); notes.reload() }
  async function askDoc() {
    if (!req.trim()) return
    await supabase.from('notifications').insert({ user_id: cs.client_id, title: 'Document à compléter', body: `${cs.reference} : ${req.trim()}`, dedupe_key: `docreq-${id}-${Date.now()}` })
    await upd({ status: 'Documents à compléter' }, 'Demande envoyée au client.'); setReq('')
  }
  async function open(p: string) { const { data, error } = await supabase.storage.from('case-documents').createSignedUrl(p, 60); if (error) setMsg(error.message); else window.open(data.signedUrl, '_blank') }
  const fd = cs.request?.form_data || {}
  return (<div className="space-y-4"><Title sub={KINDS[cs.kind]}>{cs.reference}</Title>
    <div className="card text-sm space-y-1"><p><b>Client :</b> {cs.client?.full_name} · {cs.client?.phone} · {cs.client?.email}</p>
      {Object.entries(fd).map(([a, b]) => <p key={a}><span className="text-nuit/60">{a} :</span> {String(b)}</p>)}</div>
    <div className="card space-y-2"><label className="label">Statut</label>
      <select className="input" value={cs.status} onChange={e => upd({ status: e.target.value }, 'Statut mis à jour (client notifié).')}>{Array.from(new Set([cs.status, ...((sts.data as any[]) || []).map(s => s.label)])).map(s => <option key={s}>{s}</option>)}</select>
      <label className="label">Responsable</label>
      <select className="input" value={cs.assigned_to || ''} disabled={!admin && !profile?.permissions.includes('cases.assign')} onChange={e => upd({ assigned_to: e.target.value || null }, 'Dossier affecté.')}><option value="">Non affecté</option>{((staff.data as any[]) || []).map(s => <option key={s.id} value={s.id}>{s.full_name || s.id.slice(0, 6)} ({s.role})</option>)}</select>
      {!cs.closed_at && <button className="btn w-full" onClick={() => confirm('Clôturer ce dossier ?') && upd({ status: 'Terminé' }, 'Dossier clôturé.')}>Clôturer le dossier</button>}
      {msg && <p className="text-sm" role="status">{msg}</p>}</div>
    <div className="card space-y-2"><b>Demander un document complémentaire</b><input className="input" placeholder="Ex. : copie du diplôme" value={req} onChange={e => setReq(e.target.value)} /><button className="btn-or w-full" onClick={askDoc}>Envoyer la demande</button></div>
    <div className="card"><b>Documents</b>{!docs.data?.length ? <p className="text-sm text-nuit/60">Aucun document.</p> : (docs.data as any[]).map(d => <div key={d.id} className="flex justify-between text-sm py-1 border-b"><span>{d.doc_type} · {d.file_name}</span><button className="underline" onClick={() => open(d.storage_path)}>Télécharger</button></div>)}</div>
    <div className="card space-y-2"><b>Notes internes (invisibles du client)</b><textarea className="input" rows={2} value={note} onChange={e => setNote(e.target.value)} /><button className="btn w-full" onClick={addNote}>Ajouter la note</button>
      {((notes.data as any[]) || []).map(n => <p key={n.id} className="text-sm border-t pt-1">{n.note}<br /><i className="text-xs text-nuit/50">{dateFr(n.created_at)}</i></p>)}</div>
    {pays.data && (pays.data as any[]).length > 0 && <div className="card text-sm"><b>Paiements liés</b>{(pays.data as any[]).map(p => <p key={p.id}>{fcfa(p.amount_paid)} / {fcfa(p.amount_due)} · {p.status}</p>)}</div>}
  </div>)
}
