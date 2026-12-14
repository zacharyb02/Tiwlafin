import { useCallback, useEffect, useState } from 'react'
import { BUCKET, supabase, withSignedUrls, type EventRow, type Photo } from '../lib/supabase'
import { isOrganizer, useSession } from '../lib/useSession'
import QrCard from '../components/QrCard'
import Print, { Blobs } from '../components/Print'
import Nav from '../components/Nav'
import LoginForm from '../components/LoginForm'
import ConfirmDialog from '../components/ConfirmDialog'
import Lightbox from '../components/Lightbox'
import DownloadAll from '../components/DownloadAll'
import { useI18n } from '../lib/i18n'

export default function AdminPage({ eventId }: { eventId: string }) {
  const { t } = useI18n()
  const session = useSession()
  const userId = isOrganizer(session) ? session!.user.id : null
  const [event, setEvent] = useState<EventRow | null>(null)
  const [denied, setDenied] = useState(false)
  const [photos, setPhotos] = useState<Photo[]>([])
  const [message, setMessage] = useState<'loadFailed' | 'deleteFailed' | null>(null)
  const [open, setOpen] = useState<number | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<'deletePartyFailed' | 'noNetworkLater' | null>(null)

  const loadPhotos = useCallback(async () => {
    const { data, error } = await supabase
      .from('photos')
      .select('id, event_id, path, created_at, hidden')
      .eq('event_id', eventId)
      .order('created_at', { ascending: false })
    if (error) return setMessage('loadFailed')
    try {
      setPhotos(await withSignedUrls(data))
    } catch {
      setMessage('loadFailed')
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
    if (!confirm(t.deletePhotoConfirm)) return
    // File first, then the row: both are protected by owner-only policies
    const { data: removed, error: stErr } = await supabase.storage.from(BUCKET).remove([p.path])
    const { error: dbErr } = await supabase.from('photos').delete().eq('id', p.id)
    if (stErr || dbErr || !removed?.length) {
      console.error(stErr, dbErr)
      setMessage('deleteFailed')
    }
    loadPhotos()
  }

  async function onDeleteEvent() {
    setDeleting(true)
    setDeleteError(null)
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
        navigator.onLine ? 'deletePartyFailed' : 'noNetworkLater',
      )
      setDeleting(false)
    }
  }

  if (session === undefined) return <main className="screen-message"><Blobs /><p>{t.loading}</p></main>

  if (!userId) {
    return (
      <main className="home">
        <Nav />
        <header className="hero hero-compact">
          <Blobs />
          <h1 className="headline">
            {t.organizerSpaceA} <span className="hand">{t.organizerSpaceHand}</span>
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
        <h1 className="headline">{t.restricted}</h1>
        <p>{t.restrictedHint}</p>
        <a className="btn btn-dark" href="#/">{t.seeMyParties}</a>
      </main>
    )
  }

  if (!event) return <main className="screen-message"><Blobs /><p>{t.loading}</p></main>

  return (
    <main className="admin">
      <Nav
        links={[{ label: t.theWall, href: `#/e/${event.code}/mur` }]}
        cta={{ label: t.myParties, href: '#/' }}
      />

      <div className="admin-layout">
        <aside className="admin-side">
          <QrCard name={event.name} code={event.code} />
          <div className="actions no-print">
            <button className="btn btn-coral" onClick={() => window.print()}>{t.printQr}</button>
            <a className="btn btn-dark" href={`#/e/${event.code}/mur`} target="_blank" rel="noreferrer">
              {t.openWall}
            </a>
            <a className="btn btn-ghost" href={`#/e/${event.code}`}>{t.viewAsGuest}</a>
          </div>
          <button type="button" className="danger-link no-print" onClick={() => setConfirmOpen(true)}>
            {t.deleteParty}
          </button>
        </aside>

        <section className="admin-photos no-print">
          <h2 className="section-title">
            {photos.length === 0 ? t.noPhotoAdmin : t.memoriesShort(photos.length)}
          </h2>
          {photos.length === 0 && (
            <p className="muted empty-admin">
              {t.emptyAdmin} <span className="hand">{t.emptyAdminHand}</span>
            </p>
          )}
          {message && <p className="status error">{t[message]}</p>}
          <DownloadAll party={event.name} photos={photos} />
          <div className="print-grid">
            {photos.map((p, i) => (
              <Print key={p.id} photo={p} onOpen={() => setOpen(i)}>
                <button className="print-delete" onClick={() => onDelete(p)}>
                  {t.delete}
                </button>
              </Print>
            ))}
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title={t.warning}
        confirmLabel={t.deleteForever}
        busy={deleting}
        error={deleteError ? t[deleteError] : ''}
        onConfirm={onDeleteEvent}
        onCancel={() => {
          setConfirmOpen(false)
          setDeleteError(null)
        }}
      >
        <p>
          {t.deleteWarnA} <strong>{event.name}</strong>
          {photos.length > 0 && (
            <>
              {' '}
              {t.deleteWarnAnd} <strong>{t.photos(photos.length)}</strong>
            </>
          )}
          {t.deleteWarnEnd}
        </p>
        <p>{t.deleteWarn2}</p>
      </ConfirmDialog>

      {open !== null && photos[open] && (
        <Lightbox photos={photos} index={open} party={event.name} onIndex={setOpen} onClose={() => setOpen(null)} />
      )}
    </main>
  )
}
