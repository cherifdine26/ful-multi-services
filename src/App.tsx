import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { ReactNode } from 'react'
import { useAuth } from './lib/auth'
import { configured } from './lib/supabase'
import Layout from './components/Layout'
import { Spinner } from './components/ui'
import Home from './pages/Home'
import Services from './pages/Services'
import ServiceForm from './pages/ServiceForm'
import Catalogue from './pages/Catalogue'
import Cases from './pages/Cases'
import CaseDetail from './pages/CaseDetail'
import Notifications from './pages/Notifications'
import ProfilePage from './pages/Profile'
import Appointments from './pages/Appointments'
import Assistant from './pages/Assistant'
import AuthPage from './pages/Auth'
import Privacy from './pages/Privacy'
import CarRentalRequest from './pages/CarRentalRequest'
import AdminApp from './admin/AdminApp'

function Protected({ children, staff }: { children: ReactNode; staff?: boolean }) {
  const { session, profile, loading } = useAuth(); const loc = useLocation()
  if (loading) return <Spinner />
  if (!session) return <Navigate to="/connexion" state={{ from: loc.pathname }} replace />
  if (profile && !profile.is_active) return <div className="p-6 card m-4">Votre compte est désactivé. Contactez l’agence.</div>
  if (staff && !(profile && (profile.role === 'admin' || profile.role === 'employee'))) return <Navigate to="/" replace />
  return <>{children}</>
}

export default function App() {
  if (!configured) return (
    <div className="p-6 max-w-md mx-auto"><div className="card"><h1 className="font-display text-xl text-nuit mb-2">Configuration requise</h1>
      <p>Renseignez <code>VITE_SUPABASE_URL</code> et <code>VITE_SUPABASE_ANON_KEY</code> (voir README, étape 2).</p></div></div>)
  return (
    <Routes>
      <Route path="/admin/*" element={<Protected staff><AdminApp /></Protected>} />
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/services" element={<Services />} />
        <Route path="/demande/:slug" element={<Protected><ServiceForm /></Protected>} />
        <Route path="/logements" element={<Catalogue type="properties" />} />
        <Route path="/vehicules" element={<Catalogue type="vehicles" />} />
        <Route path="/location-voitures" element={<CarRentalRequest />} />
        <Route path="/dossiers" element={<Protected><Cases /></Protected>} />
        <Route path="/dossiers/:id" element={<Protected><CaseDetail /></Protected>} />
        <Route path="/notifications" element={<Protected><Notifications /></Protected>} />
        <Route path="/profil" element={<Protected><ProfilePage /></Protected>} />
        <Route path="/rendez-vous" element={<Protected><Appointments /></Protected>} />
        <Route path="/assistant" element={<Assistant />} />
        <Route path="/connexion" element={<AuthPage />} />
        <Route path="/reset" element={<AuthPage reset />} />
        <Route path="/confidentialite" element={<Privacy />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
