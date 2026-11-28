import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useQuery } from '../lib/hooks'
import { KINDS, dateFr } from '../lib/types'
import { Title, Spinner, ErrorBox, Empty } from '../components/ui'

export default function Cases() {
  const q = useQuery(() => supabase.from('cases').select('id,reference,kind,status,created_at').order('created_at', { ascending: false }))
  return (<div><Title sub="Suivez l’avancement de chacune de vos demandes.">Mes dossiers</Title>
    {q.loading ? <Spinner /> : q.error ? <ErrorBox msg={q.error} retry={q.reload} /> : !q.data?.length ? <Empty>Aucun dossier. <Link to="/services" className="underline">Découvrir nos services</Link></Empty> :
      <div className="space-y-3">{q.data.map((c: any) => <Link key={c.id} to={`/dossiers/${c.id}`} className="card block"><div className="flex justify-between items-start"><div><p className="font-semibold">{c.reference}</p><p className="text-sm text-nuit/70">{KINDS[c.kind]}</p></div><span className="badge">{c.status}</span></div><p className="text-xs text-nuit/50 mt-2">{dateFr(c.created_at)}</p></Link>)}</div>}</div>)
}
