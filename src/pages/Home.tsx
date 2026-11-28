import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useQuery, useSettings, waLink } from '../lib/hooks'
import { FORMS } from '../lib/forms'
import { dateFr } from '../lib/types'

export default function Home() {
  const nav = useNavigate(); const [q, setQ] = useState(''); const s = useSettings()
  const news = useQuery(() => supabase.from('articles').select('id,title,image_url,category,published_at').eq('status', 'publie').order('published_at', { ascending: false }).limit(3))
  const tem = useQuery(() => supabase.from('testimonials').select('id,author,content').eq('is_published', true).limit(5))
  const wa = waLink(s.whatsapp, 'Bonjour, je souhaite parler à un conseiller.')
  return (<div className="space-y-6 -mt-4 -mx-4">
    <section className="px-4 pt-4">
      <div className="relative overflow-hidden rounded-3xl border border-nuit/10 bg-white px-5 py-7 text-center shadow-[0_10px_30px_rgba(16,43,67,0.12)]">
        <div className="absolute left-0 top-0 h-1.5 w-full bg-gradient-to-r from-nuit via-[#C8A45D] to-nuit" />
        <img
          src="/logo-ful.jpg"
          alt="Logo FUL MULTI SERVICES"
          className="mx-auto mb-4 h-28 w-28 rounded-full border-4 border-white object-cover shadow-[0_6px_20px_rgba(16,43,67,0.18)] ring-2 ring-[#C8A45D]"
        />
        <h2 className="font-display text-2xl font-bold uppercase text-nuit">Notre Agence</h2>
        <p className="mt-2 text-xl font-bold text-nuit">FUL MULTI SERVICES</p>
        <p className="mt-2 text-sm font-medium text-nuit/75">Votre partenaire de confiance pour tous vos services</p>
        <div className="mx-auto mt-4 max-w-md rounded-2xl bg-gris px-4 py-3 text-sm text-nuit/80">
          <span className="mr-1" aria-hidden="true">📍</span>
          Abomey-Calavi, Akassato - Dans la première von à gauche après le Rond-point Kérékou
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <a
            href="tel:+22950086108"
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-nuit px-4 py-3 font-semibold text-white shadow-sm transition-opacity active:opacity-80"
          >
            <span aria-hidden="true">📞</span>
            Appeler +229 50 08 61 08
          </a>
          <a
            href="https://wa.me/33652849181"
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-3 font-semibold text-white shadow-sm transition-opacity active:opacity-80"
          >
            <span aria-hidden="true">💬</span>
            WhatsApp +33 6 52 84 91 81
          </a>
        </div>
      </div>
    </section>
    <section className="relative text-white bg-nuit">
      <img src="/img/monde.jpg" alt="Réseau mondial de voyages" className="absolute inset-0 w-full h-full object-cover opacity-40" />
      <div className="relative p-6 pt-8 pb-10">
        <img src="/img/logo.jpg" alt="Logo FUL MULTI SERVICES" className="w-40 rounded-xl mb-4" />
        <h1 className="font-display text-3xl leading-tight">Bienvenue chez FUL MULTI SERVICES</h1>
        <p className="text-or mt-2 italic">Rêvons grand et ensemble.</p>
        <p className="mt-3 text-white/90 text-sm">Voyages, visas, études, logements, véhicules et services financiers : une agence, un seul espace pour suivre vos démarches.</p>
        <form className="mt-5 flex gap-2" onSubmit={e => { e.preventDefault(); nav('/services?q=' + encodeURIComponent(q)) }}>
          <input className="input text-nuit" placeholder="Rechercher un service…" value={q} onChange={e => setQ(e.target.value)} aria-label="Rechercher un service" />
          <button className="btn-or" aria-label="Rechercher">OK</button></form>
        <div className="mt-4 grid grid-cols-1 gap-2">
          <Link to="/services" className="btn-or">Découvrir nos services</Link>
          {wa ? <a href={wa} target="_blank" rel="noreferrer" className="btn-ghost">Contacter un conseiller</a> : <Link to="/rendez-vous" className="btn-ghost">Contacter un conseiller</Link>}
        </div></div></section>
    <div className="px-4 space-y-6">
      <section><h2 className="font-display text-xl text-nuit mb-3">Services populaires</h2>
        <div className="grid grid-cols-2 gap-3">
          {FORMS.slice(0, 2).map(f => <Link key={f.slug} to={`/demande/${f.slug}`} className="card p-0 overflow-hidden"><img src={f.image} alt="" loading="lazy" className="h-24 w-full object-cover" /><p className="p-3 font-semibold text-sm">{f.title}</p></Link>)}
          <Link to="/logements" className="card p-0 overflow-hidden"><img src="/img/logement.jpg" alt="" loading="lazy" className="h-24 w-full object-cover" /><p className="p-3 font-semibold text-sm">Logements</p></Link>
          <Link to="/vehicules" className="card p-0 overflow-hidden"><img src="/img/vehicule-fortuner.jpg" alt="" loading="lazy" className="h-24 w-full object-cover" /><p className="p-3 font-semibold text-sm">Véhicules</p></Link>
        </div></section>
      {(news.data || []).length > 0 && <section><h2 className="font-display text-xl text-nuit mb-3">Actualités</h2>
        <div className="space-y-3">{news.data!.map((a: any) => <div key={a.id} className="card"><span className="badge">{a.category || 'Actualité'}</span><p className="font-semibold mt-1">{a.title}</p><p className="text-xs text-nuit/60">{dateFr(a.published_at)}</p></div>)}</div></section>}
      {(tem.data || []).length > 0 && <section><h2 className="font-display text-xl text-nuit mb-3">Témoignages</h2>
        <div className="space-y-3">{tem.data!.map((t: any) => <figure key={t.id} className="card"><blockquote className="italic">{t.content}</blockquote><figcaption className="text-sm mt-2 text-nuit/70">— {t.author}</figcaption></figure>)}</div></section>}
      <section className="card">
        <h2 className="font-display text-xl text-nuit mb-2">Nous contacter</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <a
            href="tel:+22950086108"
            className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-nuit px-4 py-3 font-semibold text-white shadow-sm transition-opacity active:opacity-80"
          >
            Appeler +229 50 08 61 08
          </a>
          <a
            href="https://wa.me/33652849181"
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#25D366] px-4 py-3 font-semibold text-white shadow-sm transition-opacity active:opacity-80"
          >
            WhatsApp +33 6 52 84 91 81
          </a>
        </div>
      </section>
    </div></div>)
}
