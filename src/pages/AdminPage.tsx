import { useCallback, useEffect, useState } from 'react'
import { BUCKET, supabase, withSignedUrls, type EventRow, type Photo } from '../lib/supabase'
import { isOrganizer, useSession } from '../lib/useSession'
import QrCard from '../components/QrCard'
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

  if (session === undefined) return <main className="page center"><p className="muted">Chargement…</p></main>

  if (!userId) {
    return (
      <main className="page narrow">
        <h1>Espace organisateur</h1>
        <LoginForm />
      </main>
    )
  }

  if (denied) {
    return (
      <main className="page center">
        <h1>Accès réservé</h1>
        <p className="muted">Cette soirée n'est pas la vôtre.</p>
        <a className="btn" href="#/">Mes soirées</a>
      </main>
    )
  }

  if (!event) return <main className="page center"><p className="muted">Chargement…</p></main>

  return (
    <main className="page center">
      <p className="no-print left"><a href="#/">← Mes soirées</a></p>
      <QrCard name={event.name} code={event.code} />
      <div className="actions no-print">
        <button className="btn" onClick={() => window.print()}>🖨️ Imprimer</button>
        <a className="btn secondary" href={`#/e/${event.code}`}>Page invités</a>
        <a className="btn secondary" href={`#/e/${event.code}/mur`} target="_blank" rel="noreferrer">
          📺 Le mur
        </a>
      </div>

      <section className="no-print">
        <h2>{photos.length} photo{photos.length > 1 ? 's' : ''}</h2>
        {message && <p className="status error">{message}</p>}
        <div className="grid">
          {photos.map((p) => (
            <figure key={p.id} className="tile">
              <img src={p.url} alt="" loading="lazy" />
              <button className="tile-delete" onClick={() => onDelete(p)} aria-label="Supprimer">
                🗑️
              </button>
            </figure>
          ))}
        </div>
      </section>
    </main>
  )
}
