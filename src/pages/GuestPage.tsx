import { useCallback, useEffect, useRef, useState } from 'react'
import {
  BUCKET,
  joinEvent,
  supabase,
  withSignedUrls,
  type EventRow,
  type Photo,
} from '../lib/supabase'
import { compressImage } from '../lib/image'
import { useI18n } from '../lib/i18n'
import Print, { Blobs, CameraIcon, Logo } from '../components/Print'
import BackButton from '../components/BackButton'
import LangSwitch from '../components/LangSwitch'
import Lightbox from '../components/Lightbox'
import DownloadAll from '../components/DownloadAll'

type Status = 'idle' | 'uploading' | 'done' | 'error'
type MsgKey = 'openFailed' | 'noNetwork' | 'loadFailed' | 'preparing' | 'sendingLong' | 'sent' | 'sendFailed'

export default function GuestPage({ code }: { code: string }) {
  const { t } = useI18n()
  const [event, setEvent] = useState<EventRow | null>(null)
  const [notFound, setNotFound] = useState(false)
  const [photos, setPhotos] = useState<Photo[]>([])
  const [status, setStatus] = useState<Status>('idle')
  const [msg, setMsg] = useState<MsgKey | null>(null) // a key, so it follows the language switch
  const [freshId, setFreshId] = useState<string | null>(null)
  const [open, setOpen] = useState<number | null>(null)
  const lastDone = useRef(0)

  // 1. Join the party with its code (anonymous session), then read it
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const id = await joinEvent(code)
        if (cancelled) return
        if (!id) return setNotFound(true)
        const { data, error } = await supabase
          .from('events')
          .select('id, name, event_date, code')
          .eq('id', id)
          .single()
        if (cancelled) return
        if (error || !data) throw error
        setEvent(data)
      } catch (err) {
        console.error(err)
        if (!cancelled) setMsg(navigator.onLine ? 'openFailed' : 'noNetwork')
      }
    })()
    return () => {
      cancelled = true
    }
  }, [code])

  // 2. Load the gallery, newest first
  const loadPhotos = useCallback(async (eventId: string) => {
    const { data, error } = await supabase
      .from('photos')
      .select('id, event_id, path, created_at, hidden')
      .eq('event_id', eventId)
      .eq('hidden', false)
      .order('created_at', { ascending: false })
    if (error) return setMsg('loadFailed')
    try {
      setPhotos(await withSignedUrls(data))
    } catch {
      setMsg('loadFailed')
    }
  }, [])

  useEffect(() => {
    if (event) loadPhotos(event.id)
  }, [event, loadPhotos])

  // 3. Upload starts as soon as a file is picked
  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = '' // allow picking the same file again
    if (!file || !event) return

    lastDone.current = 0
    setStatus('uploading')
    setMsg('preparing')
    const path = `${event.id}/${crypto.randomUUID()}.jpg`
    try {
      const blob = await compressImage(file)

      setMsg('sendingLong')
      const { error: upErr } = await supabase.storage
        .from(BUCKET)
        .upload(path, blob, { contentType: blob.type || 'image/jpeg' })
      if (upErr) throw upErr

      const { data: row, error: insErr } = await supabase
        .from('photos')
        .insert({ event_id: event.id, path })
        .select('id, event_id, path, created_at, hidden')
        .single()
      if (insErr) throw insErr

      // Show it at the top right away, then refresh the rest quietly
      const [fresh] = await withSignedUrls([row])
      if (fresh) {
        setPhotos((prev) => [fresh, ...prev.filter((p) => p.id !== fresh.id)])
        setFreshId(fresh.id)
      }
      setStatus('done')
      setMsg('sent')
      const stamp = Date.now()
      lastDone.current = stamp
      setTimeout(() => {
        if (lastDone.current !== stamp) return // a newer upload took over
        setStatus('idle')
        setMsg(null)
      }, 4000)
      loadPhotos(event.id)
    } catch (err) {
      console.error(err)
      setStatus('error')
      setMsg(navigator.onLine ? 'sendFailed' : 'noNetwork')
    }
  }

  const message = msg ? t[msg] : ''

  if (notFound) {
    return (
      <main className="screen-message">
        <Blobs />
        <LangSwitch className="lang-corner" />
        <h1 className="headline">{t.partyNotFound}</h1>
        <p>{t.partyNotFoundHint}</p>
        <a className="btn btn-dark" href="#/">{t.enterCode}</a>
      </main>
    )
  }

  if (!event) {
    return (
      <main className="screen-message">
        <Blobs />
        <p>{message || t.openingParty}</p>
        {message && (
          <button className="btn btn-dark" onClick={() => window.location.reload()}>{t.retry}</button>
        )}
      </main>
    )
  }

  const busy = status === 'uploading'

  return (
    <main className="guest">
      <header className="hero hero-guest">
        <Blobs />
        <BackButton fallback="#/" className="back-corner" />
        <LangSwitch className="lang-corner" />
        <p className="hero-kicker">
          <Logo />
        </p>
        <h1 className="headline">{event.name}</h1>

        <label className={`shutter${busy ? ' busy' : ''}`}>
          <span className="shutter-disc">
            <CameraIcon />
          </span>
          <span className="shutter-label">{busy ? t.sending : t.takePhoto}</span>
          <input
            className="visually-hidden"
            type="file"
            accept="image/*"
            onChange={onPick}
            disabled={busy}
          />
        </label>

        <p className={`status ${status}`} role="status" aria-live="polite">
          {message}
        </p>
      </header>

      <section className="prints">
        {photos.length === 0 ? (
          <p className="empty">
            {t.noPhotoYet} <span className="hand">{t.beFirst}</span>
          </p>
        ) : (
          <>
            <div className="prints-head">
              <p className="count">{t.memories(photos.length)}</p>
              <DownloadAll party={event.name} photos={photos} />
            </div>
            <div className="print-grid">
              {photos.map((p, i) => (
                <Print key={p.id} photo={p} fresh={p.id === freshId} onOpen={() => setOpen(i)} />
              ))}
            </div>
          </>
        )}
      </section>

      {open !== null && photos[open] && (
        <Lightbox photos={photos} index={open} party={event.name} onIndex={setOpen} onClose={() => setOpen(null)} />
      )}
    </main>
  )
}
