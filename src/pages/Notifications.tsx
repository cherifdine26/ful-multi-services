import { supabase } from '../lib/supabase'
import { useQuery } from '../lib/hooks'
import { dateFr } from '../lib/types'
import { Title, Spinner, ErrorBox, Empty } from '../components/ui'

export default function Notifications() {
  const q = useQuery(() => supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(100))
  async function read(id: string) { await supabase.from('notifications').update({ read_at: new Date().toISOString() }).eq('id', id); q.reload() }
  async function readAll() { await supabase.from('notifications').update({ read_at: new Date().toISOString() }).is('read_at', null); q.reload() }
  return (<div><Title>Notifications</Title>
    {q.loading ? <Spinner /> : q.error ? <ErrorBox msg={q.error} retry={q.reload} /> : !q.data?.length ? <Empty>Aucune notification.</Empty> : <>
      <button className="btn-ghost w-full mb-3" onClick={readAll}>Tout marquer comme lu</button>
      <div className="space-y-2">{q.data.map((n: any) => <button key={n.id} onClick={() => !n.read_at && read(n.id)} className={`card w-full text-left ${n.read_at ? 'opacity-60' : 'border-l-4 border-l-or'}`}>
        <p className="font-semibold">{n.title}</p>{n.body && <p className="text-sm">{n.body}</p>}<p className="text-xs text-nuit/50 mt-1">{dateFr(n.created_at)}</p></button>)}</div></>}</div>)
}
