import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useQuery } from '../lib/hooks'
import { dateFr } from '../lib/types'
import { FORMS } from '../lib/forms'
import { Title, Spinner } from '../components/ui'
import { closeWhatsAppTab, finishWhatsAppTab, prepareWhatsAppTab } from '../lib/whatsapp'

const STATUS: Record<string, string> = { en_attente: 'En attente', accepte: 'Accepté', refuse: 'Refusé', reprogramme: 'Reprogrammé', annule: 'Annulé' }
export default function Appointments() {
  const { session, profile } = useAuth()
  const q = useQuery(() => supabase.from('appointments').select('*').order('starts_at', { ascending: false }))
  const [f, setF] = useState({ service: FORMS[0].title, when: '', mode: 'agence', reason: '' }); const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false); const [whatsappFallback, setWhatsappFallback] = useState('')
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setMsg('')
    if (!f.when || new Date(f.when) <= new Date()) { setMsg('Choisissez une date et une heure à venir.'); return }
    if (!f.reason.trim()) { setMsg('Indiquez le motif.'); return }
    setWhatsappFallback('')
    const whatsappTab = prepareWhatsAppTab()
    setBusy(true)
    try {
      const { error } = await supabase.from('appointments').insert({ client_id: session!.user.id, starts_at: new Date(f.when).toISOString(), mode: f.mode, reason: `${f.service} — ${f.reason.trim()}` })
      if (error) {
        closeWhatsAppTab(whatsappTab)
        setMsg('Erreur : ' + error.message)
        return
      }
      const [dateSouhaitee, heure] = f.when.split('T')
      const fallback = finishWhatsAppTab(whatsappTab,
        `Nouvelle demande Rendez-vous - Nom : ${profile?.full_name || ''} - WhatsApp : ${profile?.phone || ''} - Service : ${f.service} - Date : ${dateSouhaitee} - Heure : ${heure} - Message : ${f.reason.trim()}`)
      setWhatsappFallback(fallback)
      setMsg('Votre demande a été envoyée au secrétariat sur WhatsApp.')
      setF({ ...f, reason: '' })
      q.reload()
    } catch (error) {
      closeWhatsAppTab(whatsappTab)
      setMsg('Erreur : ' + (error instanceof Error ? error.message : 'envoi impossible'))
    } finally {
      setBusy(false)
    }
  }
  return (<div className="space-y-4"><Title sub="Le rendez-vous est confirmé uniquement après acceptation par l’agence.">Rendez-vous</Title>
    <form onSubmit={submit} className="card space-y-3">
      <div><label className="label" htmlFor="s">Service concerné</label><select id="s" className="input" value={f.service} onChange={e => setF({ ...f, service: e.target.value })}>{[...FORMS.map(x => x.title), 'Logement', 'Location de véhicule', 'Autre'].map(t => <option key={t}>{t}</option>)}</select></div>
      <div><label className="label" htmlFor="w">Date et heure souhaitées</label><input id="w" type="datetime-local" className="input" value={f.when} onChange={e => setF({ ...f, when: e.target.value })} /></div>
      <div><label className="label" htmlFor="m">Mode</label><select id="m" className="input" value={f.mode} onChange={e => setF({ ...f, mode: e.target.value })}><option value="agence">À l’agence</option><option value="telephone">Par téléphone</option><option value="visio">Visioconférence (si disponible)</option></select></div>
      <div><label className="label" htmlFor="r">Motif</label><textarea id="r" className="input" rows={2} value={f.reason} onChange={e => setF({ ...f, reason: e.target.value })} /></div>
      <button className="btn-or w-full" disabled={busy}>{busy ? 'Envoi…' : 'Demander ce rendez-vous'}</button>
      {msg && <p className="text-sm" role="status">{msg}</p>}
      {whatsappFallback && <a className="btn-ghost w-full" href={whatsappFallback} target="_blank" rel="noreferrer">Ouvrir WhatsApp</a>}
    </form>
    <h2 className="font-display text-xl text-nuit">Mes rendez-vous</h2>
    {q.loading ? <Spinner /> : !q.data?.length ? <p className="text-nuit/60">Aucun rendez-vous.</p> : q.data.map((a: any) => <div key={a.id} className="card"><div className="flex justify-between"><p className="font-semibold">{dateFr(a.starts_at)}</p><span className="badge">{STATUS[a.status]}</span></div><p className="text-sm">{a.reason}</p><p className="text-xs text-nuit/60">Mode : {a.mode}</p></div>)}</div>)
}
