import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useQuery } from '../lib/hooks'
import { dateFr, fcfa } from '../lib/types'
import { Spinner, ErrorBox, Title } from '../components/ui'

export default function Finance({ canWrite }: { canWrite: boolean }) {
  const { session } = useAuth()
  const pays = useQuery(() => supabase.from('payments').select('*,client:profiles!payments_client_id_fkey(full_name),case:cases(reference)').order('created_at', { ascending: false }).limit(300))
  const exps = useQuery(() => supabase.from('expenses').select('*').order('spent_at', { ascending: false }).limit(300))
  const cases = useQuery(() => supabase.from('cases').select('id,reference,client_id,client:profiles!cases_client_id_fkey(full_name)').order('created_at', { ascending: false }).limit(300))
  const [f, setF] = useState({ case_id: '', due: '', paid: '', method: 'Espèces', reference: '' }); const [e, setE] = useState({ category: '', amount: '', note: '' }); const [msg, setMsg] = useState('')
  async function addPay(ev: React.FormEvent) {
    ev.preventDefault(); const c: any = ((cases.data as any[]) || []).find(x => x.id === f.case_id)
    if (!c) return setMsg('Choisissez un dossier.'); const paid = Number(f.paid || 0), due = Number(f.due || 0)
    if (paid < 0 || due < 0 || (!paid && !due)) return setMsg('Montants invalides.')
    const status = paid <= 0 ? 'en_attente' : paid >= due && due > 0 ? 'confirme' : 'partiel'
    // Enregistrement MANUEL par le personnel : source = 'manual'. Aucun paiement en ligne n'est simulé.
    const { error } = await supabase.from('payments').insert({ case_id: c.id, client_id: c.client_id, amount_due: due, amount_paid: paid, method: f.method, reference: f.reference || null, status, source: 'manual', paid_at: paid ? new Date().toISOString() : null, recorded_by: session!.user.id })
    setMsg(error ? error.message : 'Paiement enregistré (client notifié).'); if (!error) { setF({ ...f, due: '', paid: '', reference: '' }); pays.reload() }
  }
  async function addExp(ev: React.FormEvent) {
    ev.preventDefault(); if (!e.category.trim() || Number(e.amount) <= 0) return setMsg('Catégorie et montant requis.')
    const { error } = await supabase.from('expenses').insert({ category: e.category.trim() + (e.note ? ' — ' + e.note : ''), amount: Number(e.amount), author_id: session!.user.id }); setMsg(error ? error.message : 'Dépense enregistrée.'); if (!error) { setE({ category: '', amount: '', note: '' }); exps.reload() }
  }
  function csv() {
    const rows = [['Date', 'Client', 'Dossier', 'Montant demandé', 'Montant payé', 'Solde', 'Mode', 'Référence', 'Statut'], ...((pays.data as any[]) || []).map(p => [p.created_at?.slice(0, 10), p.client?.full_name, p.case?.reference, p.amount_due, p.amount_paid, Math.max(p.amount_due - p.amount_paid, 0), p.method, p.reference, p.status])]
    const b = new Blob(['\ufeff' + rows.map(r => r.map(x => `"${String(x ?? '').replace(/"/g, '""')}"`).join(';')).join('\n')], { type: 'text/csv' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'rapport-paiements.csv'; a.click()
  }
  if (pays.loading) return <Spinner />; if (pays.error) return <ErrorBox msg={pays.error} />
  const P = (pays.data as any[]) || [], X = (exps.data as any[]) || []
  const rec = P.reduce((a, p) => a + Number(p.amount_paid), 0), dep = X.reduce((a, p) => a + Number(p.amount), 0), bal = P.reduce((a, p) => a + Math.max(p.amount_due - p.amount_paid, 0), 0)
  return (<div className="space-y-4"><Title>Gestion financière</Title>
    <div className="grid grid-cols-3 gap-2 text-center">{[['Recettes', rec], ['Dépenses', dep], ['Soldes dus', bal]].map(([l, v]) => <div key={l as string} className="card p-2"><p className="text-xs text-nuit/60">{l}</p><p className="font-semibold text-sm">{fcfa(v as number)}</p></div>)}</div>
    <button className="btn-ghost w-full" onClick={csv}>Exporter le rapport (CSV)</button>{msg && <p className="card text-sm" role="status">{msg}</p>}
    {canWrite && <><form onSubmit={addPay} className="card space-y-2"><b>Enregistrer un paiement</b>
      <select className="input" value={f.case_id} onChange={e => setF({ ...f, case_id: e.target.value })}><option value="">Dossier…</option>{((cases.data as any[]) || []).map(c => <option key={c.id} value={c.id}>{c.reference} — {c.client?.full_name}</option>)}</select>
      <div className="grid grid-cols-2 gap-2"><input className="input" type="number" min="0" placeholder="Montant demandé" value={f.due} onChange={e => setF({ ...f, due: e.target.value })} /><input className="input" type="number" min="0" placeholder="Montant payé" value={f.paid} onChange={e => setF({ ...f, paid: e.target.value })} /></div>
      <select className="input" value={f.method} onChange={e => setF({ ...f, method: e.target.value })}>{['Espèces', 'Mobile money', 'Virement', 'Autre'].map(m => <option key={m}>{m}</option>)}</select><input className="input" placeholder="Référence" value={f.reference} onChange={e => setF({ ...f, reference: e.target.value })} /><button className="btn-or w-full">Enregistrer</button></form>
      <form onSubmit={addExp} className="card space-y-2"><b>Enregistrer une dépense</b><input className="input" placeholder="Catégorie" value={e.category} onChange={ev => setE({ ...e, category: ev.target.value })} /><input className="input" type="number" min="0" placeholder="Montant (XOF)" value={e.amount} onChange={ev => setE({ ...e, amount: ev.target.value })} /><button className="btn w-full">Ajouter</button></form></>}
    <h2 className="font-display text-lg">Paiements</h2>{P.map(p => <div key={p.id} className="card text-sm"><div className="flex justify-between"><b>{p.client?.full_name}</b><span className="badge">{p.status}</span></div><p>{p.case?.reference} · {fcfa(p.amount_paid)} / {fcfa(p.amount_due)} · {p.method} · {p.reference}</p><p className="text-xs text-nuit/50">{dateFr(p.created_at)}</p></div>)}
    <h2 className="font-display text-lg">Dépenses</h2>{X.map(x => <div key={x.id} className="card text-sm flex justify-between"><span>{x.category}</span><b>{fcfa(x.amount)}</b></div>)}</div>)
}
