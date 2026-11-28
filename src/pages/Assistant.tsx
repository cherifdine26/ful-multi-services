import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useQuery, useSettings, waLink } from '../lib/hooks'
import { Title } from '../components/ui'

interface Msg { role: 'user' | 'assistant'; content: string }
export default function Assistant() {
  const s = useSettings(); const faq = useQuery(() => supabase.from('faqs').select('id,question,answer').eq('is_active', true).order('sort_order'))
  const [msgs, setMsgs] = useState<Msg[]>([{ role: 'assistant', content: 'Bonjour ! Je peux présenter nos services, vous orienter et préparer une liste de documents. Pour les règles officielles, vérifiez toujours auprès des autorités.' }])
  const [text, setText] = useState(''); const [busy, setBusy] = useState(false); const [off, setOff] = useState(false)
  async function send(e: React.FormEvent) {
    e.preventDefault(); const t = text.trim(); if (!t || busy) return
    const next: Msg[] = [...msgs, { role: 'user', content: t }]; setMsgs(next); setText(''); setBusy(true)
    const { data, error } = await supabase.functions.invoke('assistant', { body: { messages: next.slice(-10) } })
    setBusy(false)
    if (error || !data?.reply) { setOff(true); setMsgs([...next, { role: 'assistant', content: 'L’assistant n’est pas disponible pour le moment. Consultez la FAQ ci-dessous ou contactez un conseiller.' }]); return }
    setMsgs([...next, { role: 'assistant', content: data.reply }])
  }
  const wa = waLink(s.whatsapp, 'Bonjour, je souhaite parler à un conseiller.')
  return (<div className="space-y-3"><Title>Assistant FUL</Title>
    <div className="space-y-2">{msgs.map((m, i) => <div key={i} className={`rounded-2xl px-4 py-3 text-sm max-w-[90%] whitespace-pre-wrap ${m.role === 'user' ? 'bg-nuit text-white ml-auto' : 'bg-white border'}`}>{m.content}</div>)}{busy && <p className="text-sm text-nuit/60">…</p>}</div>
    <form onSubmit={send} className="flex gap-2"><input className="input" value={text} onChange={e => setText(e.target.value)} placeholder="Votre question…" aria-label="Votre question" /><button className="btn-or" disabled={busy}>Envoyer</button></form>
    <div className="grid grid-cols-2 gap-2"><Link to="/rendez-vous" className="btn-ghost text-sm">Conseiller humain</Link>{wa && <a className="btn-ghost text-sm" href={wa} target="_blank" rel="noreferrer">WhatsApp</a>}</div>
    {(off || true) && (faq.data || []).length > 0 && <section><h2 className="font-display text-lg text-nuit mt-4 mb-2">Questions fréquentes</h2>{faq.data!.map((x: any) => <details key={x.id} className="card mb-2"><summary className="font-medium cursor-pointer">{x.question}</summary><p className="text-sm mt-2">{x.answer}</p></details>)}</section>}</div>)
}
