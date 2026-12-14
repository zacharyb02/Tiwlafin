import { useCallback, useEffect, useState } from 'react'
import { BUCKET, supabase, withSignedUrls, type EventRow, type Photo } from '../lib/supabase'
import { isOrganizer, useSession } from '../lib/useSession'
import QrCard from '../components/QrCard'
import Print, { Blobs } from '../components/Print'
import Nav from '../components/Nav'
import LoginForm from '../components/LoginForm'
import ConfirmDialog from '../components/ConfirmDialog'

export default function AdminPage({ eventId }: { eventId: string }) {
  const session = useSession()
  const userId = isOrganizer(session) ? session!.user.id : null
  const [event, setEvent] = useState<EventRow | null>(null)
  const [denied, setDenied] = useState(false)
  const [photos, setPhotos] = useState<Photo[]>([])
  const [message, setMessage] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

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

  async function onDeleteEvent() {
    setDeleting(true)
    setDeleteError('')
    try {
      // 1. Files: everything under {event_id}/ in the bucket (rows alone would leave orphans)
      const { data: files, error: listErr } = await supabase.storage
        .from(BUCKET)
        .list(eventId, { limit: 1000 })
      if (listErr) throw listErr
      const paths = (files ?? []).map((f) => `${eventId}/${f.name}`)
      for (let i = 0; i < paths.length; i += 100) {
        const { error } = await supabase.storage.from(BUCKET).remove(paths.slice(i, i + 100))
        if (error) throw error
      }
      // 2. The party: photo rows and memberships go with it (on delete cascade)
      const { data: gone, error: delErr } = await supabase.from('events').delete().eq('id', eventId).select('id')
      if (delErr) throw delErr
      if (!gone?.length) throw new Error('not deleted')
      window.location.hash = '#/'
    } catch (err) {
      console.error(err)
      setDeleteError(
        navigator.onLine ? 'La soirée n’a pas pu être supprimée. Réessayez.' : 'Pas de réseau. Réessayez une fois connecté.',
      )
      setDeleting(false)
    }
  }

  if (session === undefined) return <main className="screen-message"><Blobs /><p>Chargement…</p></main>

  if (!userId) {
    return (
      <main className="home">
        <Nav />
        <header className="hero hero-compact">
          <Blobs />
          <h1 className="headline">
            Espace <span className="hand">organisateur</span>
          </h1>
        </header>
        <div className="organizer">
          <div className="panel">
            <LoginForm />
          </div>
        </div>
      </main>
    )
  }

  if (denied) {
    return (
      <main className="screen-message">
        <Blobs />
        <h1 className="headline">Accès réservé</h1>
        <p>Seul l'organisateur de cette soirée peut la gérer.</p>
        <a className="btn btn-dark" href="#/">Voir mes soirées</a>
      </main>
    )
  }

  if (!event) return <main className="screen-message"><Blobs /><p>Chargement…</p></main>

  return (
    <main className="admin">
      <Nav
        links={[{ label: 'Le mur', href: `#/e/${event.code}/mur` }]}
        cta={{ label: 'Mes soirées', href: '#/' }}
      />

      <div className="admin-layout">
        <aside className="admin-side">
          <QrCard name={event.name} code={event.code} />
          <div className="actions no-print">
            <button className="btn btn-coral" onClick={() => window.print()}>Imprimer le QR code</button>
            <a className="btn btn-dark" href={`#/e/${event.code}/mur`} target="_blank" rel="noreferrer">
              Ouvrir le mur
            </a>
            <a className="btn btn-ghost" href={`#/e/${event.code}`}>Voir comme un invité</a>
          </div>
          <button type="button" className="danger-link no-print" onClick={() => setConfirmOpen(true)}>
            Supprimer la soirée
          </button>
        </aside>

        <section className="admin-photos no-print">
          <h2 className="section-title">
            {photos.length === 0
              ? 'Pas encore de photo'
              : `${photos.length} souvenir${photos.length > 1 ? 's' : ''}`}
          </h2>
          {photos.length === 0 && (
            <p className="muted empty-admin">
              Imprimez le QR code et posez-le sur les tables. <span className="hand">Les photos arriveront ici.</span>
            </p>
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

      <ConfirmDialog
        open={confirmOpen}
        title="Attention"
        confirmLabel="Supprimer définitivement"
        busy={deleting}
        error={deleteError}
        onConfirm={onDeleteEvent}
        onCancel={() => {
          setConfirmOpen(false)
          setDeleteError('')
        }}
      >
        <p>
          Vous allez supprimer <strong>{event.name}</strong>
          {photos.length > 0 && (
            <>
              {' '}
              et ses <strong>{photos.length} photo{photos.length > 1 ? 's' : ''}</strong>
            </>
          )}
          , pour tout le monde.
        </p>
        <p>Le QR code et le lien ne fonctionneront plus. Cette action est définitive.</p>
      </ConfirmDialog>
    </main>
  )
}
