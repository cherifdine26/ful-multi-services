import { useEffect, useState, useCallback } from 'react'
import { supabase } from './supabase'

export function useOnline() {
  const [on, setOn] = useState(navigator.onLine)
  useEffect(() => {
    const a = () => setOn(true), b = () => setOn(false)
    window.addEventListener('online', a); window.addEventListener('offline', b)
    return () => { window.removeEventListener('online', a); window.removeEventListener('offline', b) }
  }, [])
  return on
}

// Paramètres de l'agence (téléphone, WhatsApp, adresse, horaires) : saisis par l'admin, jamais inventés
export function useSettings() {
  const [s, setS] = useState<Record<string, string>>({})
  useEffect(() => {
    supabase.from('agency_settings').select('key,value').then(({ data }) => {
      const o: Record<string, string> = {}; (data || []).forEach((r: any) => { if (r.value) o[r.key] = r.value }); setS(o)
    })
  }, [])
  return s
}

export function useQuery<T>(fn: () => PromiseLike<{ data: T | null; error: any }>, deps: any[] = []) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const run = useCallback(async () => {
    setLoading(true)
    try { const r = await fn(); setData(r.data); setError(r.error ? r.error.message : null) }
    catch (e: any) { setError(navigator.onLine ? (e?.message || 'Erreur') : 'Vous êtes hors ligne.') }
    setLoading(false)
  }, deps) // eslint-disable-line
  useEffect(() => { run() }, [run])
  return { data, error, loading, reload: run }
}

export const waLink = (num: string | undefined, text: string) =>
  num ? `https://wa.me/${num.replace(/\D/g, '')}?text=${encodeURIComponent(text)}` : null
