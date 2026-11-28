import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useQuery } from '../lib/hooks'
import { fcfa } from '../lib/types'
import { Title, Spinner, ErrorBox, Empty } from '../components/ui'

export default function Catalogue({ type }: { type: 'properties' | 'vehicles' }) {
  const { session } = useAuth(); const isV = type === 'vehicles'
  const q = useQuery(() => supabase.from(type).select('*').eq('is_active', true).order(isV ? 'brand' : 'city'), [type])
  const [open, setOpen] = useState<string | null>(null); const [d1, setD1] = useState(''); const [d2, setD2] = useState(''); const [msg, setMsg] = useState('')
  async function send(item: any) {
    setMsg('')
    if (isV && (!d1 || !d2 || d2 < d1)) { setMsg('Choisissez des dates valides.'); return }
    const form_data: any = isV ? { vehicule_id: item.id, vehicule: `${item.brand} ${item.model}`, du: d1, au: d2 } : { logement_id: item.id, reference: item.reference, ville: item.city }
    const { data, error } = await supabase.from('requests').insert({ client_id: session!.user.id, kind: isV ? 'vehicle' : 'housing', form_data }).select('id').single()
    if (error) { setMsg('Envoi impossible : ' + error.message); return }
    const { data: c } = await supabase.from('cases').select('reference').eq('request_id', data.id).maybeSingle()
    setMsg(`Demande envoyée. Dossier ${c?.reference || ''}. L’agence confirme la disponibilité.`); setOpen(null)
  }
  return (<div><Title sub="La disponibilité est toujours confirmée par l’agence.">{isV ? 'Location de véhicules' : 'Logements'}</Title>
    {q.loading ? <Spinner /> : q.error ? <ErrorBox msg={q.error} retry={q.reload} /> : !q.data?.length ? <Empty>Aucune annonce publiée pour le moment.</Empty> :
      <div className="space-y-4">{q.data.map((it: any) => (<div key={it.id} className="card p-0 overflow-hidden">
        {it.photos?.[0] && <img src={it.photos[0]} alt="" loading="lazy" className="h-44 w-full object-cover" />}
        <div className="p-4 space-y-1">
          <p className="font-display text-lg text-nuit">{isV ? `${it.brand} ${it.model} ${it.year || ''}` : (it.reference || it.property_type)}</p>
          <p className="text-sm">{isV ? `${it.vehicle_type || ''} · ${it.seats || '?'} places` : `${it.city || ''} ${it.area ? '· ' + it.area : ''} · ${it.property_type || ''} · ${it.bedrooms ?? '?'} ch.`}</p>
          {it.description && <p className="text-sm">{it.description}</p>}
          {it.conditions && <p className="text-xs text-nuit/60">Conditions : {it.conditions}</p>}
          <p className="font-semibold text-nuit">{isV ? `${fcfa(it.daily_rate_xof)} / jour` : fcfa(it.price_xof)}</p>
          {!session ? <Link to="/connexion" className="btn w-full mt-2">Se connecter pour demander</Link> :
            open === it.id ? <div className="space-y-2 mt-2">{isV && <><input type="date" className="input" value={d1} onChange={e => setD1(e.target.value)} aria-label="Début" /><input type="date" className="input" value={d2} onChange={e => setD2(e.target.value)} aria-label="Fin" /></>}
              <button className="btn-or w-full" onClick={() => send(it)}>Confirmer ma demande</button></div>
              : <button className="btn w-full mt-2" onClick={() => setOpen(it.id)}>{isV ? 'Réserver ce véhicule' : 'Demander ce logement'}</button>}
        </div></div>))}</div>}
    {msg && <p className="card mt-4" role="status">{msg}</p>}</div>)
}
