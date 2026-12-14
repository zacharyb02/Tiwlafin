import { useCallback, useEffect, useState } from 'react'
import { BUCKET, supabase, withSignedUrls, type EventRow, type Photo } from '../lib/supabase'
import { isOrganizer, useSession } from '../lib/useSession'
import QrCard from '../components/QrCard'
import Print from '../components/Print'
import LoginForm from '../components/LoginForm'

export default function AdminPage({ eventId }: { eventId: string }) {
  const session = useSession()
  const userId = isOrganizer(session) ? session!.user.id : null
  const [event, setEvent] = useState<EventRow | null>(null)
  const [denied, setDenied] = useState(false)
  const [photos, setPhotos] = useState<Photo[]>([])
  const [message, setMessage] = useState('')

  const loadPhotos = useCallback(async () => {
    const { data, error } = await supabase
      .from('photos')
      .select('id, event_id, path, created_at, hidden')
      .eq('event_id', eventId)
      .order('created_at', { ascending: false })
    if (error) return setMessage('Impossible de charger les photos, réessayez.')
    try {
      setPhotos(await withSignedUrls(data))
    } catch {
      setMessage('Impossible de charger les photos, réessayez.')
    }
  }, [eventId])

  useEffect(() => {
    if (!userId) return
    supabase
      .from('events')
      .select('id, name, event_date, code')
      .eq('id', eventId)
      .eq('owner_id', userId)
      .maybeSingle()
      .then(({ data }) => {
        if (!data) return setDenied(true)
        setEvent(data)
        loadPhotos()
      })
  }, [userId, eventId, loadPhotos])

  async function onDelete(p: Photo) {
    if (!confirm('Supprimer cette photo pour tout le monde ?')) return
    // File first, then the row: both are protected by owner-only policies
    const { data: removed, error: stErr } = await supabase.storage.from(BUCKET).remove([p.path])
    const { error: dbErr } = await supabase.from('photos').delete().eq('id', p.id)
    if (stErr || dbErr || !removed?.length) {
      console.error(stErr, dbErr)
      setMessage('Suppression impossible, réessayez.')
    }
    loadPhotos()
  }

  if (session === undefined) return <main className="screen-message"><p>Chargement…</p></main>

  if (!userId) {
    return (
      <main className="home">
        <header className="band band-home">
          <h1 className="display brand-title">Espace organisateur</h1>
        </header>
        <div className="home-body">
          <LoginForm />
        </div>
      </main>
    )
  }

  if (denied) {
    return (
      <main className="screen-message">
        <h1 className="display">Accès réservé</h1>
        <p>Seul l'organisateur de cette soirée peut la gérer.</p>
        <a className="btn" href="#/">Voir mes soirées</a>
      </main>
    )
  }

  if (!event) return <main className="screen-message"><p>Chargement…</p></main>

  return (
    <main className="admin">
      <nav className="admin-nav no-print">
        <a href="#/">Mes soirées</a>
      </nav>

      <div className="admin-layout">
        <aside className="admin-side">
          <QrCard name={event.name} code={event.code} />
          <div className="actions no-print">
            <button className="btn" onClick={() => window.print()}>Imprimer le QR code</button>
            <a className="btn secondary" href={`#/e/${event.code}/mur`} target="_blank" rel="noreferrer">
              Ouvrir le mur
            </a>
            <a className="btn secondary" href={`#/e/${event.code}`}>Voir comme un invité</a>
          </div>
        </aside>

        <section className="admin-photos no-print">
          <h2 className="section-title">
            {photos.length === 0
              ? 'Pas encore de photo'
              : `${photos.length} photo${photos.length > 1 ? 's' : ''}`}
          </h2>
          {photos.length === 0 && (
            <p className="empty-admin">Imprimez le QR code et posez-le sur les tables : les photos apparaîtront ici.</p>
          )}
          {message && <p className="status error">{message}</p>}
          <div className="print-grid">
            {photos.map((p) => (
              <Print key={p.id} photo={p}>
                <button className="print-delete" onClick={() => onDelete(p)}>
                  Supprimer
                </button>
              </Print>
            ))}
          </div>
        </section>
      </div>
    </main>
  )
}
