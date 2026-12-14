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
import Print, { Blobs, CameraIcon, Logo } from '../components/Print'
import BackButton from '../components/BackButton'

type Status = 'idle' | 'uploading' | 'done' | 'error'

export default function GuestPage({ code }: { code: string }) {
  const [event, setEvent] = useState<EventRow | null>(null)
  const [notFound, setNotFound] = useState(false)
  const [photos, setPhotos] = useState<Photo[]>([])
  const [status, setStatus] = useState<Status>('idle')
  const [message, setMessage] = useState('')
  const [freshId, setFreshId] = useState<string | null>(null)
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
        if (!cancelled)
          setMessage(navigator.onLine ? 'Impossible d’ouvrir la soirée, réessayez.' : 'Pas de réseau, réessayez.')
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
    if (error) {
      setMessage('Impossible de charger les photos, réessayez.')
      return
    }
    try {
      setPhotos(await withSignedUrls(data))
    } catch {
      setMessage('Impossible de charger les photos, réessayez.')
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
    setMessage('Préparation de la photo…')
    const path = `${event.id}/${crypto.randomUUID()}.jpg`
    try {
      const blob = await compressImage(file)

      setMessage('Envoi en cours…')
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
      setMessage('Envoyée ! Elle est dans la pellicule.')
      const stamp = Date.now()
      lastDone.current = stamp
      setTimeout(() => {
        if (lastDone.current !== stamp) return // a newer upload took over
        setStatus('idle')
        setMessage('')
      }, 4000)
      loadPhotos(event.id)
    } catch (err) {
      console.error(err)
      setStatus('error')
      setMessage(
        navigator.onLine
          ? "L'envoi a échoué, réessayez."
          : 'Pas de réseau, réessayez.',
      )
    }
  }

  if (notFound) {
    return (
      <main className="screen-message">
        <Blobs />
        <h1 className="headline">Soirée introuvable</h1>
        <p>Le lien est peut-être incomplet. Scannez à nouveau le QR code de la soirée.</p>
        <a className="btn btn-dark" href="#/">Entrer un code</a>
      </main>
    )
  }

  if (!event) {
    return (
      <main className="screen-message">
        <Blobs />
        <p>{message || 'Ouverture de la soirée…'}</p>
        {message && (
          <button className="btn btn-dark" onClick={() => window.location.reload()}>Réessayer</button>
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
        <p className="hero-kicker">
          <Logo />
        </p>
        <h1 className="headline">{event.name}</h1>

        <label className={`shutter${busy ? ' busy' : ''}`}>
          <span className="shutter-disc">
            <CameraIcon />
          </span>
          <span className="shutter-label">{busy ? 'Envoi…' : 'Prendre une photo'}</span>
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
            Aucune photo pour l'instant. <span className="hand">La première, c'est vous ?</span>
          </p>
        ) : (
          <>
            <p className="count">
              {photos.length} souvenir{photos.length > 1 ? 's' : ''} de la soirée
            </p>
            <div className="print-grid">
              {photos.map((p) => (
                <Print key={p.id} photo={p} fresh={p.id === freshId} />
              ))}
            </div>
          </>
        )}
      </section>
    </main>
  )
}
