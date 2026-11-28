import { NavLink, Outlet, Link, useLocation } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { useAuth } from '../lib/auth'
import { useOnline, useSettings, waLink } from '../lib/hooks'
import { supabase } from '../lib/supabase'

const tabs = [
  { to: '/', label: 'Accueil', icon: '⌂' }, { to: '/services', label: 'Services', icon: '✦' },
  { to: '/dossiers', label: 'Mes dossiers', icon: '▤' }, { to: '/notifications', label: 'Notifications', icon: '◔' },
  { to: '/profil', label: 'Profil', icon: '☺' }]

export default function Layout() {
  const online = useOnline(); const s = useSettings(); const { session } = useAuth(); const loc = useLocation()
  const [unread, setUnread] = useState(0)
  useEffect(() => {
    if (!session) { setUnread(0); return }
    supabase.from('notifications').select('id', { count: 'exact', head: true }).is('read_at', null).then(({ count }) => setUnread(count || 0))
  }, [session, loc.pathname])
  const wa = waLink(s.whatsapp, 'Bonjour FUL MULTI SERVICES, j’ai une question.')
  return (
    <div className="min-h-screen flex flex-col max-w-xl mx-auto bg-gris">
      {!online && <div className="bg-or text-nuit text-center text-sm py-2 px-3" role="status">Vous êtes hors ligne. Connexion, envoi de dossiers et synchronisation nécessitent internet.</div>}
      <header className="bg-nuit text-white px-4 py-3 flex items-center gap-3 sticky top-0 z-20">
        <Link to="/" className="flex items-center gap-2"><img src="/icon-192.png" alt="" width="36" height="36" className="rounded-lg" /><span className="font-display tracking-wide">FUL MULTI SERVICES</span></Link>
        <Link to="/assistant" className="ml-auto text-or text-sm underline">Assistant</Link>
      </header>
      <main className="flex-1 p-4 pb-40"><Outlet /></main>
      {wa && <a href={wa} target="_blank" rel="noreferrer" aria-label="Écrire sur WhatsApp" className="fixed right-4 bottom-24 z-30 bg-[#25D366] text-white rounded-full w-14 h-14 flex items-center justify-center shadow-lg text-2xl">✆</a>}
      <nav className="fixed bottom-0 inset-x-0 max-w-xl mx-auto bg-white border-t border-black/10 grid grid-cols-5 z-30" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        {tabs.map(t => (
          <NavLink key={t.to} to={t.to} end={t.to === '/'} className={({ isActive }) => `relative flex flex-col items-center py-2 text-[11px] min-h-[56px] ${isActive ? 'text-nuit font-semibold' : 'text-nuit/50'}`}>
            <span className="text-xl leading-none">{t.icon}</span>{t.label}
            {t.to === '/notifications' && unread > 0 && <span className="absolute top-1 right-5 bg-or text-nuit text-[10px] rounded-full px-1.5">{unread}</span>}
          </NavLink>))}
      </nav>
    </div>)
}
