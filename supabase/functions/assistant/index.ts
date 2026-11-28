// Edge Function : assistant IA configurable. AUCUNE clé dans le frontend.
// Secrets à définir : AI_API_KEY (obligatoire), AI_API_URL (défaut Anthropic), AI_MODEL (obligatoire).
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' }
const SYSTEM = `Tu es l'assistant de FUL MULTI SERVICES (agence au Bénin : voyages, visas, études, logements, véhicules, services financiers).
Réponds en français, de façon courte et claire. Tu peux présenter les services, répondre aux questions générales, orienter vers le bon service,
expliquer les étapes générales d'une démarche, aider à préparer une liste de documents et formuler une demande de rendez-vous.
RÈGLES : n'invente jamais de conditions d'obtention de visa, de tarifs, de délais ni de règles administratives ; renvoie vers les sources officielles
et vers un conseiller humain. Ne promets jamais un visa, une admission ou un billet. Ne demande jamais de mot de passe, code OTP ou donnée bancaire.`
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const key = Deno.env.get('AI_API_KEY'), model = Deno.env.get('AI_MODEL')
  if (!key || !model) return new Response(JSON.stringify({ error: 'Assistant non configuré' }), { status: 503, headers: { ...cors, 'Content-Type': 'application/json' } })
  const { messages } = await req.json().catch(() => ({ messages: [] }))
  const clean = (Array.isArray(messages) ? messages : []).slice(-10).map((m: any) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content || '').slice(0, 2000) }))
  const r = await fetch(Deno.env.get('AI_API_URL') || 'https://api.anthropic.com/v1/messages', {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model, max_tokens: 600, system: SYSTEM, messages: clean })
  })
  if (!r.ok) return new Response(JSON.stringify({ error: 'Erreur du fournisseur IA' }), { status: 502, headers: { ...cors, 'Content-Type': 'application/json' } })
  const d = await r.json()
  return new Response(JSON.stringify({ reply: d.content?.[0]?.text ?? '' }), { headers: { ...cors, 'Content-Type': 'application/json' } })
})
