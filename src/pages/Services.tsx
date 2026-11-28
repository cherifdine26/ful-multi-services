import { Link, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useQuery } from '../lib/hooks'
import { FORMS } from '../lib/forms'
import { fcfa } from '../lib/types'
import { Title, Spinner } from '../components/ui'

export default function Services() {
  const [sp, setSp] = useSearchParams(); const q = (sp.get('q') || '').toLowerCase()
  const db = useQuery(() => supabase.from('services').select('id,name,description,indicative_price_xof,required_documents').eq('is_active', true).order('name'))
  const tiles = [
    ...FORMS.map(f => ({ to: `/demande/${f.slug}`, t: f.title, img: f.image })),
    { to: '/logements', t: 'Logements', img: '/img/logement.jpg' }, { to: '/vehicules', t: 'Catalogue de véhicules', img: '/img/vehicule-highlander.jpg' },
    { to: '/location-voitures', t: 'Location de voitures', img: '/img/vehicule-fortuner.jpg' },
    { to: '/rendez-vous', t: 'Prendre rendez-vous', img: '/img/agente.jpg' }].filter(x => x.t.toLowerCase().includes(q))
  const list = (db.data || []).filter((s: any) => (s.name + ' ' + (s.description || '')).toLowerCase().includes(q))
  return (<div>
    <Title sub="Choisissez un service pour envoyer votre demande.">Nos services</Title>
    <input className="input mb-4" placeholder="Rechercher…" value={sp.get('q') || ''} onChange={e => setSp(e.target.value ? { q: e.target.value } : {})} aria-label="Rechercher" />
    <div className="grid grid-cols-2 gap-3">{tiles.map(x => <Link key={x.to} to={x.to} className="card p-0 overflow-hidden"><img src={x.img} alt="" loading="lazy" className="h-24 w-full object-cover" /><p className="p-3 font-semibold text-sm">{x.t}</p></Link>)}</div>
    {tiles.length === 0 && <p className="text-center text-nuit/60 mt-6">Aucun service ne correspond à votre recherche.</p>}
    {db.loading ? <Spinner /> : list.length > 0 && <><h2 className="font-display text-xl text-nuit mt-6 mb-3">Détails des prestations</h2>
      <div className="space-y-3">{list.map((s: any) => <div key={s.id} className="card"><p className="font-semibold">{s.name}</p>{s.description && <p className="text-sm mt-1">{s.description}</p>}
        {s.indicative_price_xof != null && <p className="text-sm mt-1 text-nuit/70">Tarif indicatif : {fcfa(s.indicative_price_xof)} (à confirmer par l’agence)</p>}
        {Array.isArray(s.required_documents) && s.required_documents.length > 0 && <details className="mt-2 text-sm"><summary className="cursor-pointer text-nuit font-medium">Pièces à fournir</summary><ul className="list-disc ml-5 mt-1">{s.required_documents.map((d: string) => <li key={d}>{d}</li>)}</ul></details>}</div>)}</div></>}
  </div>)
}
