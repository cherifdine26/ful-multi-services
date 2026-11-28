import { useParams } from 'react-router-dom'
import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useQuery } from '../lib/hooks'
import { KINDS, dateFr, fcfa, ALLOWED_MIME, MAX_FILE, safeFileName } from '../lib/types'
import { Title, Spinner, ErrorBox } from '../components/ui'

export const DOC_TYPES = ['Passeport', 'Photo d’identité', 'Diplôme', 'Attestation', 'Justificatif', 'Autre']

export default function CaseDetail() {
  const { id } = useParams(); const { session } = useAuth()
  const c = useQuery(() => supabase.from('cases').select('*').eq('id', id!).maybeSingle(), [id])
  const h = useQuery(() => supabase.from('case_history').select('*').eq('case_id', id!).order('created_at'), [id])
  const d = useQuery(() => supabase.from('case_documents').select('*').eq('case_id', id!).order('created_at', { ascending: false }), [id])
  const p = useQuery(() => supabase.from('payments').select('*').eq('case_id', id!).order('created_at'), [id])
  const [type, setType] = useState(DOC_TYPES[0]); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false)

  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; if (!f) return; setMsg('')
    if (!ALLOWED_MIME.includes(f.type)) { setMsg('Format refusé : PDF, JPG, PNG ou WEBP uniquement.'); return }
    if (f.size > MAX_FILE) { setMsg('Fichier trop volumineux (10 Mo maximum).'); return }
    setBusy(true)
    const path = `${session!.user.id}/${id}/${Date.now()}_${safeFileName(f.name)}`
    const up = await supabase.storage.from('case-documents').upload(path, f, { contentType: f.type })
    if (up.error) { setBusy(false); setMsg('Envoi impossible : ' + up.error.message); return }
    const ins = await supabase.from('case_documents').insert({ case_id: id, owner_id: session!.user.id, doc_type: type, file_name: f.name, storage_path: path, size_bytes: f.size })
    setBusy(false); setMsg(ins.error ? 'Erreur : ' + ins.error.message : 'Document envoyé de façon sécurisée.'); e.target.value = ''; d.reload()
  }
  async function open(path: string) {
    const { data, error } = await supabase.storage.from('case-documents').createSignedUrl(path, 60) // lien temporaire
    if (error) setMsg(error.message); else window.open(data.signedUrl, '_blank')
  }
  if (c.loading) return <Spinner />
  if (c.error || !c.data) return <ErrorBox msg={c.error || 'Dossier introuvable.'} />
  const cs: any = c.data
  const paid = (p.data || []).reduce((a: number, x: any) => a + Number(x.amount_paid), 0), due = (p.data || []).reduce((a: number, x: any) => a + Number(x.amount_due), 0)
  return (<div className="space-y-4">
    <Title sub={KINDS[cs.kind]}>{cs.reference}</Title>
    <div className="card"><span className="badge">{cs.status}</span><p className="text-xs text-nuit/60 mt-2">Ouvert le {dateFr(cs.created_at)}</p>
      <p className="text-xs text-nuit/60 mt-1">L’agence vous accompagne ; elle ne garantit ni visa, ni admission, ni résultat administratif.</p></div>
    <section className="card"><h2 className="font-semibold mb-2">Historique</h2><ol className="border-l-2 border-or pl-4 space-y-2">
      {(h.data || []).map((x: any) => <li key={x.id}><p className="text-sm font-medium">{x.status}</p><p className="text-xs text-nuit/60">{dateFr(x.created_at)}</p></li>)}</ol></section>
    <section className="card space-y-2"><h2 className="font-semibold">Documents</h2>
      <select className="input" value={type} onChange={e => setType(e.target.value)} aria-label="Type de document">{DOC_TYPES.map(t => <option key={t}>{t}</option>)}</select>
      <label className={`btn-or w-full ${busy ? 'opacity-50' : ''}`}>{busy ? 'Envoi…' : 'Envoyer un document'}<input type="file" className="hidden" disabled={busy} accept=".pdf,image/jpeg,image/png,image/webp" onChange={upload} /></label>
      {msg && <p className="text-sm" role="status">{msg}</p>}
      <ul className="divide-y">{(d.data || []).map((x: any) => <li key={x.id} className="py-2 flex justify-between gap-2 text-sm"><span>{x.doc_type} · {x.file_name}</span><button className="underline text-nuit" onClick={() => open(x.storage_path)}>Ouvrir</button></li>)}</ul></section>
    <section className="card"><h2 className="font-semibold mb-2">Paiements enregistrés</h2>
      {!p.data?.length ? <p className="text-sm text-nuit/60">Aucun paiement enregistré.</p> : <>
        {p.data.map((x: any) => <div key={x.id} className="text-sm flex justify-between border-b py-1"><span>{x.paid_at ? dateFr(x.paid_at) : '—'} · {x.method || '—'} · {x.reference || ''}</span><span>{fcfa(x.amount_paid)} <i className="text-nuit/50">({x.status})</i></span></div>)}
        <p className="text-sm mt-2">Demandé : {fcfa(due)} · Payé : {fcfa(paid)} · <b>Solde : {fcfa(Math.max(due - paid, 0))}</b></p></>}</section>
  </div>)
}
