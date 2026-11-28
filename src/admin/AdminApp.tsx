import { NavLink, Routes, Route, Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import Dashboard from './Dashboard'
import { CasesAdmin, CaseAdmin } from './Cases'
import { Clients, Staff } from './People'
import Finance from './Finance'
import AppointmentsAdmin from './AppointmentsAdmin'
import { Crud, CRUDS } from './Crud'
import Audit from './Audit'
import CarRequestsAdmin from './CarRequestsAdmin'

export default function AdminApp() {
  const { profile } = useAuth(); const admin = profile?.role === 'admin'
  const has = (p: string) => admin || profile?.permissions.includes(p)
  const tabs = [
    { to: '', label: 'Tableau', show: true }, { to: 'dossiers', label: 'Dossiers', show: true }, { to: 'rendez-vous', label: 'RDV', show: true },
    { to: 'clients', label: 'Clients', show: has('clients.read') }, { to: 'finance', label: 'Finance', show: has('finance.read') },
    { to: 'demandes-voitures', label: 'Locations', show: true }, { to: 'services', label: 'Services', show: admin }, { to: 'annonces', label: 'Annonces', show: admin }, { to: 'equipe', label: 'Employés', show: admin },
    { to: 'parametres', label: 'Paramètres', show: admin }, { to: 'journal', label: 'Journal', show: admin }].filter(t => t.show)
  return (<div className="min-h-screen bg-gris max-w-5xl mx-auto">
    <header className="bg-nuit text-white px-4 py-3 flex items-center gap-3 sticky top-0 z-20"><span className="font-display">FUL — {admin ? 'Administration' : 'Espace employé'}</span><Link to="/" className="ml-auto text-or text-sm underline">Quitter</Link></header>
    <nav className="bg-white border-b overflow-x-auto whitespace-nowrap sticky top-[52px] z-10">{tabs.map(t => <NavLink key={t.to} to={t.to} end={t.to === ''} className={({ isActive }) => `inline-block px-4 py-3 text-sm ${isActive ? 'border-b-2 border-or font-semibold text-nuit' : 'text-nuit/60'}`}>{t.label}</NavLink>)}</nav>
    <main className="p-4 pb-16"><Routes>
      <Route index element={<Dashboard />} /><Route path="dossiers" element={<CasesAdmin />} /><Route path="dossiers/:id" element={<CaseAdmin />} />
      <Route path="rendez-vous" element={<AppointmentsAdmin />} />
      <Route path="demandes-voitures" element={<CarRequestsAdmin />} />
      {has('clients.read') && <Route path="clients" element={<Clients />} />}
      {has('finance.read') && <Route path="finance" element={<Finance canWrite={!!has('finance.write')} />} />}
      {admin && <><Route path="services" element={<Crud def={CRUDS.services} />} /><Route path="equipe" element={<Staff />} />
        <Route path="annonces" element={<Announcements />} /><Route path="parametres" element={<Crud def={CRUDS.agency_settings} />} /><Route path="journal" element={<Audit />} /></>}
    </Routes></main></div>)
}
import { useState } from 'react'
function Announcements() {
  const [k, setK] = useState<keyof typeof CRUDS>('properties')
  const opts: [keyof typeof CRUDS, string][] = [['properties', 'Logements'], ['vehicles', 'Véhicules'], ['articles', 'Actualités / offres'], ['testimonials', 'Témoignages'], ['faqs', 'FAQ'], ['case_statuses', 'Étapes de suivi']]
  return (<div><select className="input mb-4" value={k} onChange={e => setK(e.target.value as any)} aria-label="Type d’annonce">{opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select><Crud key={k} def={CRUDS[k]} /></div>)
}
