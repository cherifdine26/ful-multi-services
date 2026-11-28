export type Role = 'client' | 'employee' | 'admin'
export interface Profile { id: string; full_name: string | null; phone: string | null; email: string | null; role: Role; permissions: string[]; is_active: boolean }
export const fcfa = (n: number | null | undefined) => `${new Intl.NumberFormat('fr-FR').format(Number(n || 0))} FCFA`
export const dateFr = (d: string | null | undefined) => d ? new Date(d).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }) : '—'
export const KINDS: Record<string, string> = { flight: 'Billet d’avion', visa: 'Visa & immigration', study: 'Études à l’étranger', housing: 'Logement', vehicle: 'Location de véhicule', finance: 'Service financier', appointment: 'Rendez-vous', other: 'Autre' }
// Validation partagée (testée dans src/lib/validate.test.ts)
export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)
export const isPhone = (s: string) => /^\+?[0-9 ()-]{8,20}$/.test(s)
export const safeFileName = (n: string) => n.normalize('NFD').replace(/[^\w.\-]+/g, '_').slice(-80)
export const ALLOWED_MIME = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
export const MAX_FILE = 10 * 1024 * 1024
