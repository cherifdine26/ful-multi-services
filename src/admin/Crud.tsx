import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useQuery } from '../lib/hooks'
import { Spinner, ErrorBox, Title } from '../components/ui'

type FType = 'text' | 'textarea' | 'number' | 'bool' | 'photos' | 'lines' | 'select' | 'datetime'
export interface CrudDef { table: string; title: string; pk?: string; label: (r: any) => string; fields: { n: string; l: string; t: FType; o?: string[] }[]; order: string; toggle?: string; noDelete?: boolean }
const P: CrudDef['fields'][number] = { n: 'photos', l: 'Photos', t: 'photos' }
export const CRUDS: Record<string, CrudDef> = {
  services: { table: 'services', title: 'Services', order: 'name', toggle: 'is_active', label: r => r.name, fields: [{ n: 'name', l: 'Nom', t: 'text' }, { n: 'description', l: 'Description', t: 'textarea' }, { n: 'indicative_price_xof', l: 'Tarif indicatif (XOF)', t: 'number' }, { n: 'required_documents', l: 'Pièces à fournir (une par ligne)', t: 'lines' }, { n: 'is_active', l: 'Actif', t: 'bool' }] },
  properties: { table: 'properties', title: 'Logements', order: 'city', toggle: 'is_active', label: r => `${r.reference || ''} ${r.city || ''}`, fields: [{ n: 'reference', l: 'Nom / référence', t: 'text' }, { n: 'city', l: 'Ville', t: 'text' }, { n: 'area', l: 'Localisation générale', t: 'text' }, { n: 'property_type', l: 'Type', t: 'text' }, { n: 'bedrooms', l: 'Chambres', t: 'number' }, { n: 'price_xof', l: 'Prix (XOF)', t: 'number' }, { n: 'description', l: 'Description', t: 'textarea' }, { n: 'conditions', l: 'Conditions', t: 'textarea' }, P, { n: 'is_active', l: 'Publié (disponible)', t: 'bool' }] },
  vehicles: { table: 'vehicles', title: 'Véhicules', order: 'brand', toggle: 'is_active', label: r => `${r.brand} ${r.model}`, fields: [{ n: 'brand', l: 'Marque', t: 'text' }, { n: 'model', l: 'Modèle', t: 'text' }, { n: 'year', l: 'Année', t: 'number' }, { n: 'vehicle_type', l: 'Type', t: 'text' }, { n: 'seats', l: 'Places', t: 'number' }, { n: 'daily_rate_xof', l: 'Tarif journalier (XOF)', t: 'number' }, { n: 'conditions', l: 'Conditions', t: 'textarea' }, P, { n: 'is_active', l: 'Disponible', t: 'bool' }] },
  articles: { table: 'articles', title: 'Actualités / offres', order: 'published_at', label: r => r.title, fields: [{ n: 'title', l: 'Titre', t: 'text' }, { n: 'category', l: 'Catégorie (Actualité, Offre…)', t: 'text' }, { n: 'body', l: 'Contenu', t: 'textarea' }, { n: 'image_url', l: 'Image (URL)', t: 'text' }, { n: 'status', l: 'Statut', t: 'select', o: ['brouillon', 'publie'] }] },
  testimonials: { table: 'testimonials', title: 'Témoignages', order: 'author', label: r => r.author, fields: [{ n: 'author', l: 'Auteur', t: 'text' }, { n: 'content', l: 'Témoignage', t: 'textarea' }, { n: 'is_published', l: 'Publié', t: 'bool' }] },
  faqs: { table: 'faqs', title: 'FAQ', order: 'sort_order', label: r => r.question, fields: [{ n: 'question', l: 'Question', t: 'text' }, { n: 'answer', l: 'Réponse', t: 'textarea' }, { n: 'sort_order', l: 'Ordre', t: 'number' }, { n: 'is_active', l: 'Actif', t: 'bool' }] },
  case_statuses: { table: 'case_statuses', title: 'Étapes de suivi', order: 'sort_order', label: r => `${r.sort_order}. ${r.label}`, fields: [{ n: 'label', l: 'Libellé', t: 'text' }, { n: 'sort_order', l: 'Ordre', t: 'number' }, { n: 'is_final', l: 'Étape finale (clôture le dossier)', t: 'bool' }] },
  agency_settings: { table: 'agency_settings', title: 'Paramètres de l’agence', pk: 'key', order: 'key', noDelete: false, label: r => `${r.key} : ${r.value || '(vide)'}`, fields: [{ n: 'key', l: 'Clé : whatsapp, phone, email, address, hours', t: 'text' }, { n: 'value', l: 'Valeur (WhatsApp : chiffres avec indicatif, ex. 229…)', t: 'text' }] }
}

export function Crud({ def }: { def: CrudDef }) {
  const pk = def.pk || 'id'
  const q = useQuery(() => supabase.from(def.table).select('*').order(def.order, { ascending: def.order !== 'published_at' }), [def.table])
  const [edit, setEdit] = useState<any | null>(null); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false)
  async function save(e: React.FormEvent) {
    e.preventDefault(); setMsg(''); const row: any = { ...edit }; const isNew = !row.__saved; delete row.__saved
    def.fields.forEach(f => { if (f.t === 'number') row[f.n] = row[f.n] === '' || row[f.n] == null ? null : Number(row[f.n]); if (f.t === 'lines' && typeof row[f.n] === 'string') row[f.n] = row[f.n].split('\n').map((x: string) => x.trim()).filter(Boolean) })
    if (def.table === 'articles' && row.status === 'publie' && !row.published_at) row.published_at = new Date().toISOString()
    const { error } = isNew ? await supabase.from(def.table).insert(row) : await supabase.from(def.table).update(row).eq(pk, row[pk])
    if (error) setMsg(error.message); else { setEdit(null); q.reload() }
  }
  async function del(r: any) { if (!confirm('Supprimer définitivement ?')) return; const { error } = await supabase.from(def.table).delete().eq(pk, r[pk]); if (error) setMsg(error.message); q.reload() }
  async function flip(r: any) { await supabase.from(def.table).update({ [def.toggle!]: !r[def.toggle!] }).eq(pk, r[pk]); q.reload() }
  async function photo(file: File) {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5242880) return setMsg('Image JPG/PNG/WEBP, 5 Mo max.')
    setBusy(true); const path = `${def.table}/${Date.now()}_${file.name.replace(/[^\w.]+/g, '_')}`
    const up = await supabase.storage.from('catalogue').upload(path, file); setBusy(false)
    if (up.error) return setMsg(up.error.message)
    setEdit({ ...edit, photos: [...(edit.photos || []), supabase.storage.from('catalogue').getPublicUrl(path).data.publicUrl] })
  }
  if (edit) return (<form onSubmit={save} className="card space-y-3"><b>{edit.__saved ? 'Modifier' : 'Ajouter'} — {def.title}</b>
    {def.fields.map(f => <div key={f.n}><label className="label">{f.l}</label>
      {f.t === 'textarea' ? <textarea className="input" rows={3} value={edit[f.n] || ''} onChange={e => setEdit({ ...edit, [f.n]: e.target.value })} />
        : f.t === 'bool' ? <input type="checkbox" className="w-6 h-6" checked={!!edit[f.n]} onChange={e => setEdit({ ...edit, [f.n]: e.target.checked })} />
        : f.t === 'select' ? <select className="input" value={edit[f.n] || f.o![0]} onChange={e => setEdit({ ...edit, [f.n]: e.target.value })}>{f.o!.map(o => <option key={o}>{o}</option>)}</select>
        : f.t === 'lines' ? <textarea className="input" rows={4} value={Array.isArray(edit[f.n]) ? edit[f.n].join('\n') : edit[f.n] || ''} onChange={e => setEdit({ ...edit, [f.n]: e.target.value })} />
        : f.t === 'photos' ? <div className="space-y-2"><div className="flex gap-2 flex-wrap">{(edit.photos || []).map((u: string) => <div key={u} className="relative"><img src={u} alt="" className="w-20 h-20 object-cover rounded-lg" /><button type="button" className="absolute -top-2 -right-2 bg-white rounded-full w-6 h-6 border" onClick={() => setEdit({ ...edit, photos: edit.photos.filter((x: string) => x !== u) })}>×</button></div>)}</div>
          <label className="btn-ghost w-full">{busy ? 'Envoi…' : 'Ajouter une photo'}<input type="file" accept="image/*" className="hidden" onChange={e => e.target.files?.[0] && photo(e.target.files[0])} /></label></div>
        : <input className="input" type={f.t === 'number' ? 'number' : 'text'} disabled={f.n === pk && !!edit.__saved} value={edit[f.n] ?? ''} onChange={e => setEdit({ ...edit, [f.n]: e.target.value })} />}</div>)}
    {msg && <p className="text-red-700 text-sm" role="alert">{msg}</p>}<div className="flex gap-2"><button className="btn-or flex-1">Enregistrer</button><button type="button" className="btn-ghost flex-1" onClick={() => setEdit(null)}>Annuler</button></div></form>)
  return (<div><Title>{def.title}</Title><button className="btn-or w-full mb-3" onClick={() => setEdit({ photos: [], required_documents: [], is_active: def.table === 'properties' ? false : true })}>+ Ajouter</button>{msg && <p className="text-sm mb-2">{msg}</p>}
    {q.loading ? <Spinner /> : q.error ? <ErrorBox msg={q.error} /> : <div className="space-y-2">{((q.data as any[]) || []).map(r => <div key={r[pk]} className="card flex items-center gap-2 text-sm"><span className="flex-1">{def.label(r)}{def.toggle && !r[def.toggle] && <span className="badge ml-2">désactivé</span>}</span>
      {def.toggle && <button className="btn-ghost !px-3" onClick={() => flip(r)}>{r[def.toggle] ? 'Désactiver' : 'Activer'}</button>}<button className="btn-ghost !px-3" onClick={() => setEdit({ ...r, __saved: true })}>Modifier</button><button className="btn-ghost !px-3" onClick={() => del(r)} aria-label="Supprimer">🗑</button></div>)}</div>}</div>)
}
