import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { Title } from '../components/ui'
import { closeWhatsAppTab, finishWhatsAppTab, prepareWhatsAppTab } from '../lib/whatsapp'

const carTypes = ['Berline', 'SUV', '4x4', 'Mini-bus']
const pickupLocations = ['Cotonou', 'Abomey-Calavi', 'Aéroport']

export default function CarRentalRequest() {
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const [fail, setFail] = useState('')
  const [whatsappFallback, setWhatsappFallback] = useState('')
  const localToday = new Date()
  localToday.setMinutes(localToday.getMinutes() - localToday.getTimezoneOffset())
  const minDate = localToday.toISOString().slice(0, 10)

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setFail('')
    setSent(false)
    setWhatsappFallback('')
    const form = e.currentTarget
    const values = new FormData(form)
    const value = (key: string) => String(values.get(key) || '').trim()
    const dateDebut = value('date_debut')
    const dateFin = value('date_fin')
    if (dateFin < dateDebut) {
      setFail('La date de fin doit être égale ou postérieure à la date de début.')
      return
    }

    const whatsappTab = prepareWhatsAppTab()
    setBusy(true)
    try {
      const { error } = await supabase.from('car_requests').insert({
        nom: value('nom'),
        whatsapp: value('whatsapp'),
        date_debut: dateDebut,
        date_fin: dateFin,
        type_voiture: value('type_voiture'),
        lieu: value('lieu'),
        permis: value('permis'),
        message: value('message')
      })
      if (error) {
        closeWhatsAppTab(whatsappTab)
        setFail(`Envoi impossible : ${error.message}`)
        return
      }
      const fallback = finishWhatsAppTab(whatsappTab,
        `Nouvelle demande Location de voiture - Nom : ${value('nom')} - WhatsApp client : ${value('whatsapp')} - Dates : ${dateDebut} à ${dateFin} - Type : ${value('type_voiture')} - Lieu : ${value('lieu')} - Message : ${value('message')}`)
      setWhatsappFallback(fallback)
      form.reset()
      setSent(true)
    } catch (error) {
      closeWhatsAppTab(whatsappTab)
      setFail(`Envoi impossible : ${error instanceof Error ? error.message : 'erreur inconnue'}`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <Title sub="Remplissez le formulaire pour envoyer votre demande à l’agence.">Location de voitures</Title>
      {sent && <div className="card mb-4 text-sm text-green-800" role="status">
        <p>Votre demande a été envoyée au secrétariat sur WhatsApp.</p>
        {whatsappFallback && <a className="mt-2 inline-block font-semibold underline" href={whatsappFallback} target="_blank" rel="noreferrer">Ouvrir WhatsApp</a>}
      </div>}
      {fail && <p className="card mb-4 text-sm text-red-800" role="alert">{fail}</p>}
      <form className="space-y-4" onSubmit={submit}>
        <div>
          <label className="label" htmlFor="nom">Nom complet *</label>
          <input id="nom" name="nom" className="input" autoComplete="name" maxLength={200} required />
        </div>
        <div>
          <label className="label" htmlFor="whatsapp">Numéro WhatsApp *</label>
          <input id="whatsapp" name="whatsapp" className="input" type="tel" inputMode="tel" autoComplete="tel" maxLength={30} required />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="date_debut">Date de début *</label>
            <input id="date_debut" name="date_debut" className="input" type="date" min={minDate} required />
          </div>
          <div>
            <label className="label" htmlFor="date_fin">Date de fin *</label>
            <input id="date_fin" name="date_fin" className="input" type="date" min={minDate} required />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="type_voiture">Type de voiture *</label>
          <select id="type_voiture" name="type_voiture" className="input" defaultValue="" required>
            <option value="" disabled>Choisir…</option>
            {carTypes.map(type => <option key={type}>{type}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="lieu">Lieu de récupération *</label>
          <select id="lieu" name="lieu" className="input" defaultValue="" required>
            <option value="" disabled>Choisir…</option>
            {pickupLocations.map(location => <option key={location}>{location}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="permis">Numéro de permis *</label>
          <input id="permis" name="permis" className="input" maxLength={100} required />
        </div>
        <div>
          <label className="label" htmlFor="message">Message</label>
          <textarea id="message" name="message" className="input" rows={4} />
        </div>
        <button className="btn-or w-full" disabled={busy}>{busy ? 'Envoi…' : 'Envoyer'}</button>
      </form>
    </div>
  )
}
