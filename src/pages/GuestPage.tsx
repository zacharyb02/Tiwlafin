import { useCallback, useEffect, useState } from 'react'
import {
  BUCKET,
  supabase,
  withSignedUrls,
  type EventRow,
  type Photo,
} from '../lib/supabase'

type Status = 'idle' | 'uploading' | 'done' | 'error'

export default function GuestPage({ code }: { code: string }) {
  const [event, setEvent] = useState<EventRow | null>(null)
  const [notFound, setNotFound] = useState(false)
  const [photos, setPhotos] = useState<Photo[]>([])
  const [status, setStatus] = useState<Status>('idle')
  const [message, setMessage] = useState('')

  // 1. Find the event by its code
  useEffect(() => {
    let cancelled = false
    supabase
      .from('events')
      .select('id, name, event_date, code')
      .eq('code', code)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return
        if (error || !data) setNotFound(true)
        else setEvent(data)
      })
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
    setMessage('Envoi en cours…')
    const path = `${event.id}/${crypto.randomUUID()}.jpg`
    try {
      const { error: upErr } = await supabase.storage
        .from(BUCKET)
        .upload(path, file, { contentType: file.type || 'image/jpeg' })
      if (upErr) throw upErr

      const { error: insErr } = await supabase
        .from('photos')
        .insert({ event_id: event.id, path })
      if (insErr) throw insErr

      setStatus('done')
      setMessage('Envoyée !')
      await loadPhotos(event.id)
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
        <p className="muted">Chargement…</p>
      </main>
    )
  }

  return (
    <main className="page">
      <h1>{event.name}</h1>

      <label className={`big-button ${status === 'uploading' ? 'busy' : ''}`}>
        {status === 'uploading' ? 'Envoi…' : '📷 Prendre une photo'}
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
