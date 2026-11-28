import { supabase } from '../lib/supabase'
import { useQuery } from '../lib/hooks'
import { fcfa } from '../lib/types'
import { Spinner, ErrorBox } from '../components/ui'

export default function Dashboard() {
  const q = useQuery(async () => { const r = await supabase.rpc('admin_stats'); return { data: r.data as Record<string, number> | null, error: r.error } })
  if (q.loading) return <Spinner />; if (q.error || !q.data) return <ErrorBox msg={q.error || 'Indisponible'} retry={q.reload} />
  const s = q.data
  const items: [string, string][] = [['Clients', String(s.clients)], ['Nouvelles demandes', String(s.new_requests)], ['Dossiers en cours', String(s.open_cases)], ['Dossiers terminés', String(s.closed_cases)],
    ['RDV à venir', String(s.upcoming_appointments)], ['Paiements reçus', fcfa(s.payments_received)], ['Soldes en attente', fcfa(s.balance_pending)], ['Revenus enregistrés (net)', fcfa(s.payments_received - s.expenses)]]
  return (<div className="grid grid-cols-2 md:grid-cols-4 gap-3">{items.map(([l, v]) => <div key={l} className="card"><p className="text-xs text-nuit/60">{l}</p><p className="font-display text-xl text-nuit mt-1">{v}</p></div>)}</div>)
}
