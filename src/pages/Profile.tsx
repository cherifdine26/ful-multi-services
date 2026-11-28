import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { isPhone } from '../lib/types'
import { Title } from '../components/ui'

export default function ProfilePage() {
  const { profile, session, refresh, signOut } = useAuth()
  const [name, setName] = useState(profile?.full_name || ''); const [phone, setPhone] = useState(profile?.phone || ''); const [msg, setMsg] = useState('')
  async function save(e: React.FormEvent) {
    e.preventDefault(); setMsg('')
    if (phone && !isPhone(phone)) { setMsg('Numéro de téléphone invalide.'); return }
    const { error } = await supabase.from('profiles').update({ full_name: name.trim(), phone: phone.trim() }).eq('id', session!.user.id)
    setMsg(error ? 'Erreur : ' + error.message : 'Profil enregistré.'); refresh()
  }
  return (<div className="space-y-4"><Title sub={profile?.email || ''}>Mon profil</Title>
    <form onSubmit={save} className="card space-y-3">
      <div><label className="label" htmlFor="n">Nom complet</label><input id="n" className="input" value={name} onChange={e => setName(e.target.value)} /></div>
      <div><label className="label" htmlFor="p">Téléphone</label><input id="p" className="input" type="tel" inputMode="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+229 …" /></div>
      <button className="btn w-full">Enregistrer</button>{msg && <p className="text-sm" role="status">{msg}</p>}</form>
    <div className="card space-y-2"><Link to="/rendez-vous" className="btn-ghost w-full">Mes rendez-vous</Link>
      {profile && profile.role !== 'client' && <Link to="/admin" className="btn-or w-full">Espace {profile.role === 'admin' ? 'administrateur' : 'employé'}</Link>}
      <Link to="/confidentialite" className="btn-ghost w-full">Politique de confidentialité</Link>
      <button className="btn w-full" onClick={signOut}>Se déconnecter</button></div></div>)
}
