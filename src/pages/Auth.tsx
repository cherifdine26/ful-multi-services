import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { isEmail, isPhone } from '../lib/types'
import { Title } from '../components/ui'

export default function AuthPage({ reset }: { reset?: boolean }) {
  const nav = useNavigate(); const loc: any = useLocation(); const [mode, setMode] = useState<'in' | 'up' | 'forgot'>('in')
  const [f, setF] = useState({ name: '', phone: '', email: '', pw: '' }); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false)
  const to = loc.state?.from || '/'
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setMsg('')
    if (reset) { if (f.pw.length < 8) return setMsg('8 caractères minimum.'); setBusy(true); const { error } = await supabase.auth.updateUser({ password: f.pw }); setBusy(false); return error ? setMsg(error.message) : nav('/') }
    if (!isEmail(f.email)) return setMsg('Adresse e-mail invalide.')
    if (mode !== 'forgot' && f.pw.length < 8) return setMsg('Mot de passe : 8 caractères minimum.')
    if (mode === 'up' && (!f.name.trim() || (f.phone && !isPhone(f.phone)))) return setMsg('Vérifiez votre nom et votre numéro de téléphone.')
    setBusy(true)
    try {
      if (mode === 'in') { const { error } = await supabase.auth.signInWithPassword({ email: f.email, password: f.pw }); if (error) setMsg('Identifiants incorrects.'); else nav(to, { replace: true }) }
      else if (mode === 'up') {
        const { data, error } = await supabase.auth.signUp({ email: f.email, password: f.pw, options: { data: { full_name: f.name.trim() } } })
        if (error) setMsg(error.message)
        else { if (data.user && f.phone) await supabase.from('profiles').update({ phone: f.phone.trim() }).eq('id', data.user.id); setMsg(data.session ? '' : 'Compte créé. Vérifiez votre e-mail pour confirmer.'); if (data.session) nav(to, { replace: true }) }
      } else { await supabase.auth.resetPasswordForEmail(f.email, { redirectTo: location.origin + '/reset' }); setMsg('Si un compte existe, un e-mail de récupération vient d’être envoyé.') }
    } catch { setMsg(navigator.onLine ? 'Erreur réseau.' : 'Vous êtes hors ligne.') }
    setBusy(false)
  }
  return (<form onSubmit={submit} className="space-y-3 pt-4" noValidate>
    <img src="/img/logo.jpg" alt="FUL MULTI SERVICES" className="w-40 mx-auto rounded-xl" />
    <Title>{reset ? 'Nouveau mot de passe' : mode === 'in' ? 'Connexion' : mode === 'up' ? 'Créer un compte' : 'Mot de passe oublié'}</Title>
    {mode === 'up' && !reset && <><div><label className="label" htmlFor="a1">Nom complet</label><input id="a1" className="input" autoComplete="name" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></div>
      <div><label className="label" htmlFor="a2">Téléphone</label><input id="a2" className="input" type="tel" autoComplete="tel" value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} /></div></>}
    {!reset && <div><label className="label" htmlFor="a3">E-mail</label><input id="a3" className="input" type="email" autoComplete="email" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></div>}
    {(mode !== 'forgot' || reset) && <div><label className="label" htmlFor="a4">Mot de passe</label><input id="a4" className="input" type="password" autoComplete={mode === 'in' ? 'current-password' : 'new-password'} value={f.pw} onChange={e => setF({ ...f, pw: e.target.value })} /></div>}
    {msg && <p className="text-sm text-nuit" role="alert">{msg}</p>}
    <button className="btn-or w-full" disabled={busy}>{busy ? '…' : reset ? 'Enregistrer' : mode === 'in' ? 'Se connecter' : mode === 'up' ? 'Créer mon compte' : 'Envoyer le lien'}</button>
    {!reset && <div className="text-center text-sm space-y-1"><button type="button" className="underline" onClick={() => setMode(mode === 'in' ? 'up' : 'in')}>{mode === 'in' ? 'Pas de compte ? Créer un compte' : 'J’ai déjà un compte'}</button><br />{mode === 'in' && <button type="button" className="underline" onClick={() => setMode('forgot')}>Mot de passe oublié ?</button>}</div>}
    {mode === 'up' && <p className="text-xs text-nuit/60 text-center">En créant un compte, vous acceptez notre politique de confidentialité.</p>}
  </form>)
}
