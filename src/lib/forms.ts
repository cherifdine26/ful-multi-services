export interface Field { name: string; label: string; type?: 'text' | 'date' | 'datetime-local' | 'number' | 'tel' | 'email' | 'textarea' | 'select'; options?: string[]; required?: boolean }
export interface FormDef { kind: string; slug: string; title: string; intro: string; image: string; fields: Field[]; notice?: string; wa: string }

const traveler: Field[] = [
  { name: 'nom', label: 'Nom complet', required: true },
  { name: 'telephone', label: 'Téléphone', type: 'tel', required: true },
  { name: 'email', label: 'Adresse e-mail', type: 'email' }
]
const PAYS = ['France', 'Canada', 'États-Unis', 'Belgique', 'Allemagne', 'Italie', 'Espagne', 'Royaume-Uni', 'Autre']

export const FORMS: FormDef[] = [
  { kind: 'flight', slug: 'billet', title: 'Billet d’avion', image: '/img/avion.jpg', wa: 'Bonjour, je souhaite un devis pour un billet d’avion.',
    intro: 'Envoyez votre demande : l’agence vous répond avec un devis. Ceci n’est pas une réservation immédiate.',
    fields: [
      { name: 'depart', label: 'Ville de départ', required: true }, { name: 'destination', label: 'Destination', required: true },
      { name: 'trajet', label: 'Type de trajet', type: 'select', options: ['Aller simple', 'Aller-retour'], required: true },
      { name: 'date_depart', label: 'Date de départ', type: 'date', required: true }, { name: 'date_retour', label: 'Date de retour', type: 'date' },
      { name: 'voyageurs', label: 'Nombre de voyageurs', type: 'number', required: true },
      { name: 'classe', label: 'Classe', type: 'select', options: ['Économique', 'Affaires'], required: true },
      ...traveler, { name: 'infos', label: 'Informations complémentaires', type: 'textarea' }] },
  { kind: 'visa', slug: 'visa', title: 'Visa & immigration', image: '/img/visa.jpg', wa: 'Bonjour, je souhaite être accompagné(e) pour un visa.',
    intro: 'L’agence vous accompagne dans vos démarches. La décision appartient toujours aux autorités compétentes : aucun visa n’est garanti.',
    notice: 'Les règles officielles doivent être vérifiées auprès des autorités compétentes du pays de destination.',
    fields: [
      { name: 'pays', label: 'Pays de destination', type: 'select', options: PAYS, required: true },
      { name: 'type_visa', label: 'Type de démarche', type: 'select', options: ['Visa étudiant', 'Visa touristique', 'Visa de travail', 'Immigration régulière', 'Démarches administratives'], required: true },
      { name: 'motif', label: 'Motif du voyage', required: true }, { name: 'date_depart', label: 'Date de départ envisagée', type: 'date' },
      { name: 'situation', label: 'Situation personnelle utile à la démarche', type: 'textarea' },
      ...traveler, { name: 'infos', label: 'Informations complémentaires', type: 'textarea' }] },
  { kind: 'study', slug: 'etudes', title: 'Études à l’étranger', image: '/img/conseillers.jpg', wa: 'Bonjour, je souhaite un accompagnement pour mes études à l’étranger.',
    intro: 'Présentez votre projet d’études, un conseiller vous contactera.',
    fields: [
      { name: 'pays', label: 'Pays de destination', type: 'select', options: PAYS, required: true },
      { name: 'niveau', label: 'Niveau d’études actuel', type: 'select', options: ['Baccalauréat', 'Licence', 'Master', 'Doctorat', 'Autre'], required: true },
      { name: 'domaine', label: 'Domaine de formation', required: true }, { name: 'rentree', label: 'Rentrée souhaitée', required: true },
      { name: 'projet', label: 'Votre projet d’études', type: 'textarea', required: true },
      { name: 'logement', label: 'Besoin de logement ?', type: 'select', options: ['Oui', 'Non'] }, ...traveler] },
  { kind: 'finance', slug: 'finance', title: 'Services financiers', image: '/img/finance.jpg', wa: 'Bonjour, je souhaite des informations sur vos services financiers.',
    intro: 'Décrivez votre besoin. Toute opération réelle passe par un partenaire autorisé, dans le respect de la réglementation.',
    notice: 'Ne communiquez jamais vos codes, mots de passe ou données bancaires confidentielles.',
    fields: [
      { name: 'service', label: 'Service souhaité', required: true }, { name: 'montant', label: 'Montant', type: 'number' },
      { name: 'devise', label: 'Devise', type: 'select', options: ['XOF', 'EUR', 'USD', 'CAD'] }, { name: 'pays', label: 'Pays concerné' },
      ...traveler, { name: 'infos', label: 'Détails', type: 'textarea' }] },
  { kind: 'housing', slug: 'logement-etranger', title: 'Assistance logement à l’étranger', image: '/img/logement.jpg', wa: 'Bonjour, je souhaite une assistance pour trouver un logement à l’étranger.',
    intro: 'Décrivez votre recherche de logement afin que l’agence puisse vous accompagner.',
    fields: [
      { name: 'nom', label: 'Nom complet', required: true },
      { name: 'whatsapp', label: 'Numéro WhatsApp', type: 'tel', required: true },
      { name: 'pays', label: 'Pays', type: 'select', options: PAYS, required: true },
      { name: 'ville', label: 'Ville', required: true },
      { name: 'budget', label: 'Budget', type: 'number', required: true },
      { name: 'date_arrivee', label: 'Date d’arrivée', type: 'date', required: true },
      { name: 'duree', label: 'Durée', required: true },
      { name: 'type_logement', label: 'Type de logement', type: 'select', options: ['Studio', 'Appartement', 'Maison', 'Colocation', 'Autre'], required: true },
      { name: 'nb_personnes', label: 'Nombre de personnes', type: 'number', required: true },
      { name: 'message', label: 'Message', type: 'textarea' }] }
]
export const formBySlug = (s: string) => FORMS.find(f => f.slug === s)
