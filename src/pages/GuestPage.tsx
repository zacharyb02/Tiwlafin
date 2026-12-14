import { useCallback, useEffect, useState } from 'react'
import {
  BUCKET,
  joinEvent,
  supabase,
  withSignedUrls,
  type EventRow,
  type Photo,
} from '../lib/supabase'
import { compressImage } from '../lib/image'

type Status = 'idle' | 'uploading' | 'done' | 'error'

export default function GuestPage({ code }: { code: string }) {
  const [event, setEvent] = useState<EventRow | null>(null)
  const [notFound, setNotFound] = useState(false)
  const [photos, setPhotos] = useState<Photo[]>([])
  const [status, setStatus] = useState<Status>('idle')
  const [message, setMessage] = useState('')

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
      if (fresh) setPhotos((prev) => [fresh, ...prev.filter((p) => p.id !== fresh.id)])
      setStatus('done')
      setMessage('Envoyée !')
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
      <main className="page center">
        <h1>Soirée introuvable</h1>
        <p className="muted">Vérifiez le lien ou le QR code.</p>
      </main>
    )
  }

  if (!event) {
    return (
      <main className="page center">
        <p className="muted">{message || 'Chargement…'}</p>
        {message && (
          <button className="btn" onClick={() => window.location.reload()}>Réessayer</button>
        )}
      </main>
    )
  }

  return (
    <main className="page">
      <h1>{event.name}</h1>

      <label className={`big-button ${status === 'uploading' ? 'busy' : ''}`}>
        {status === 'uploading' ? (
          <>
            <span className="spinner" aria-hidden /> Envoi…
          </>
        ) : (
          '📷 Prendre une photo'
        )}
        <input
          type="file"
          accept="image/*"
          onChange={onPick}
          disabled={status === 'uploading'}
          hidden
        />
      </label>

      {message && <p className={`status ${status}`}>{message}</p>}

      {photos.length === 0 ? (
        <p className="muted center">Aucune photo pour l'instant. À vous !</p>
      ) : (
        <div className="grid">
          {photos.map((p) => (
            <img key={p.id} src={p.url} alt="" loading="lazy" />
          ))}
        </div>
      )}
    </main>
  )
}
