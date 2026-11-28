import { supabase } from '../lib/supabase'
import { useQuery } from '../lib/hooks'
import { Spinner, ErrorBox, Empty, Title } from '../components/ui'

function formatDate(date: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString('fr-FR')
}

export default function CarRequestsAdmin() {
  const q = useQuery(() => supabase.from('car_requests')
    .select('id,created_at,nom,whatsapp,date_debut,date_fin,type_voiture,lieu,permis,message,statut')
    .order('created_at', { ascending: false }))

  return (
    <div>
      <Title>Demandes de location de voitures</Title>
      {q.loading ? <Spinner /> : q.error ? <ErrorBox msg={q.error} retry={q.reload} /> : !q.data?.length ? <Empty>Aucune demande de location.</Empty> :
        <div className="space-y-3">{(q.data as any[]).map(request => (
          <article key={request.id} className="card space-y-2">
            <div className="flex items-start justify-between gap-2">
              <b>{request.nom}</b>
              <span className="badge">{request.statut}</span>
            </div>
            <p className="text-sm">
              WhatsApp : <a className="font-medium text-nuit underline" href={`https://wa.me/${request.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noreferrer">{request.whatsapp}</a>
            </p>
            <p className="text-sm">Dates : {formatDate(request.date_debut)} – {formatDate(request.date_fin)}</p>
            <p className="text-sm">Voiture : {request.type_voiture} · Récupération : {request.lieu}</p>
            <p className="text-sm">Permis : {request.permis}</p>
            {request.message && <p className="text-sm whitespace-pre-wrap">{request.message}</p>}
          </article>
        ))}</div>}
    </div>
  )
}
