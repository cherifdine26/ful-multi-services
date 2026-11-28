import { Title } from '../components/ui'
export default function Privacy() {
  return (<div className="space-y-3 text-sm"><Title>Politique de confidentialité</Title>
    <p className="card">⚠ Modèle à faire valider et compléter par l’agence (identité du responsable, adresse, durées exactes) avant publication.</p>
    <section className="card space-y-2"><h2 className="font-semibold">Données collectées</h2><p>Identité, coordonnées, informations de votre demande et documents que vous choisissez d’envoyer (passeport, diplômes, justificatifs). Nous ne demandons jamais de mot de passe, code OTP ni données bancaires confidentielles.</p>
      <h2 className="font-semibold">Utilisation</h2><p>Traiter vos demandes, suivre vos dossiers, vous informer (notifications, WhatsApp/e-mail après votre accord).</p>
      <h2 className="font-semibold">Sécurité</h2><p>Documents stockés de façon privée, accessibles uniquement à vous et au personnel autorisé, via des liens temporaires. Les actions administratives sont journalisées.</p>
      <h2 className="font-semibold">Conservation</h2><p>Les données sont conservées le temps nécessaire au traitement du dossier et aux obligations légales applicables.</p>
      <h2 className="font-semibold">Vos droits</h2><p>Accès, rectification et suppression : contactez l’agence. Vous pouvez modifier votre profil dans l’application.</p></section></div>)
}
