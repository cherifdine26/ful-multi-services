import { supabase } from '../lib/supabase'
import { useQuery } from '../lib/hooks'
import { dateFr } from '../lib/types'
import { Spinner, Title } from '../components/ui'
export default function Audit() {
  const q = useQuery(() => supabase.from('audit_logs').select('*,actor:profiles!audit_logs_actor_id_fkey(full_name)').order('created_at', { ascending: false }).limit(200))
  return (<div><Title sub="Actions sensibles journalisées automatiquement.">Journal d’audit</Title>{q.loading ? <Spinner /> : <div className="space-y-1">{((q.data as any[]) || []).map(l => <div key={l.id} className="card py-2 text-xs"><b>{l.action}</b> · {l.actor?.full_name || 'système'} · {l.object_type} · {dateFr(l.created_at)}<br /><span className="text-nuit/60">{JSON.stringify(l.details)}</span></div>)}</div>}</div>)
}
