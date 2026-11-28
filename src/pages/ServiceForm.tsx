import { useParams, Link, Navigate } from 'react-router-dom'
import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { formBySlug } from '../lib/forms'
import { isEmail, isPhone } from '../lib/types'
import { Title } from '../components/ui'
import { useSettings, waLink } from '../lib/hooks'
import { closeWhatsAppTab, finishWhatsAppTab, prepareWhatsAppTab } from '../lib/whatsapp'

export default function ServiceForm() {
  const { slug } = useParams(); const def = formBySlug(slug || ''); const { session, profile } = useAuth(); const s = useSettings()
  const [vals, setVals] = useState<Record<string, string>>({ nom: profile?.full_name || '', telephone: profile?.phone || '', email: profile?.email || '' })
  const [err, setErr] = useState<Record<string, string>>({}); const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<{ id: string; ref: string | null } | null>(null); const [fail, setFail] = useState('')
  const [whatsappFallback, setWhatsappFallback] = useState('')
  if (!def) return <Navigate to="/services" replace />

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setFail(''); setWhatsappFallback('')
    const er: Record<string, string> = {}
    def!.fields.forEach(f => { const v = (vals[f.name] || '').trim()
      if (f.required && !v) er[f.name] = 'Champ obligatoire'
      if (v && f.type === 'email' && !isEmail(v)) er[f.name] = 'Adresse e-mail invalide'
      if (v && f.type === 'tel' && !isPhone(v)) er[f.name] = 'Numéro invalide'
      if (v && f.type === 'number' && Number(v) < 0) er[f.name] = 'Valeur invalide' })
    if (vals.trajet === 'Aller-retour' && !vals.date_retour) er.date_retour = 'Date de retour requise'
    setErr(er); if (Object.keys(er).length) return
    setBusy(true)
    const form_data: Record<string, string> = {}; def!.fields.forEach(f => { if (vals[f.name]) form_data[f.name] = vals[f.name].trim() })
    const whatsappTab = def!.kind === 'housing' ? prepareWhatsAppTab() : null
    const { data, error } = await supabase.from('requests').insert({ client_id: session!.user.id, kind: def!.kind, form_data }).select('id').single()
    if (error) {
      closeWhatsAppTab(whatsappTab)
      setBusy(false); setFail(navigator.onLine ? 'Envoi impossible : ' + error.message : 'Vous êtes hors ligne. Réessayez avec une connexion.'); return
    }
    if (def!.kind === 'housing') {
      const fallback = finishWhatsAppTab(whatsappTab,
        `Nouvelle demande Logement à l'étranger - Nom : ${form_data.nom || ''} - WhatsApp : ${form_data.whatsapp || ''} - Pays : ${form_data.pays || ''} - Ville : ${form_data.ville || ''} - Budget : ${form_data.budget || ''} - Date arrivée : ${form_data.date_arrivee || ''} - Durée : ${form_data.duree || ''} - Type : ${form_data.type_logement || ''} - Personnes : ${form_data.nb_personnes || ''} - Message : ${form_data.message || ''}`)
      setWhatsappFallback(fallback)
    }
    const { data: c } = await supabase.from('cases').select('id,reference').eq('request_id', data.id).maybeSingle()
    setBusy(false); setDone({ id: c?.id || '', ref: c?.reference || null })
  }
  if (done) return (<div className="card text-center space-y-3"><div className="text-4xl text-or">✓</div>
    <h1 className="font-display text-xl text-nuit">Demande envoyée</h1>
    {def.kind === 'housing' && <p className="text-sm" role="status">Votre demande a été envoyée au secrétariat sur WhatsApp.</p>}
    {done.ref && <p>Votre numéro de dossier : <b>{done.ref}</b></p>}
    <p className="text-sm">Prochaine étape : l’agence examine votre demande et vous contacte. Suivez l’avancement dans « Mes dossiers ».</p>
    {whatsappFallback && <a className="btn-ghost w-full" href={whatsappFallback} target="_blank" rel="noreferrer">Ouvrir WhatsApp</a>}
    {done.id && <Link className="btn w-full" to={`/dossiers/${done.id}`}>Suivre mon dossier</Link>}</div>)
  const wa = waLink(s.whatsapp, def.wa)
  return (<form onSubmit={submit} noValidate className="space-y-4">
    <img src={def.image} alt="" className="rounded-2xl h-36 w-full object-cover" />
    <Title sub={def.intro}>{def.title}</Title>
    {def.notice && <p className="card text-sm border-or/50">⚠ {def.notice}</p>}
    {def.fields.map(f => (<div key={f.name}><label className="label" htmlFor={f.name}>{f.label}{f.required && ' *'}</label>
      {f.type === 'textarea' ? <textarea id={f.name} className="input" rows={3} value={vals[f.name] || ''} onChange={e => setVals({ ...vals, [f.name]: e.target.value })} />
        : f.type === 'select' ? <select id={f.name} className="input" value={vals[f.name] || ''} onChange={e => setVals({ ...vals, [f.name]: e.target.value })}><option value="">Choisir…</option>{f.options!.map(o => <option key={o}>{o}</option>)}</select>
        : <input id={f.name} className="input" type={f.type || 'text'} inputMode={f.type === 'tel' ? 'tel' : undefined} min={f.type === 'number' ? 0 : undefined} value={vals[f.name] || ''} onChange={e => setVals({ ...vals, [f.name]: e.target.value })} />}
      {err[f.name] && <p className="text-red-700 text-sm mt-1" role="alert">{err[f.name]}</p>}</div>))}
    {fail && <p className="text-red-700" role="alert">{fail}</p>}
    <button className="btn-or w-full" disabled={busy}>{busy ? 'Envoi…' : 'Envoyer ma demande'}</button>
    {wa && <a className="btn-ghost w-full" href={wa} target="_blank" rel="noreferrer">Écrire sur WhatsApp</a>}
  </form>)
}
