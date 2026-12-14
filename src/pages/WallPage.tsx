import { useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'
import { joinEvent, supabase, withSignedUrls, type EventRow, type Photo, type PhotoRow } from '../lib/supabase'
import { guestLink } from '../components/QrCard'
import { Blobs, Logo, stamp } from '../components/Print'
import BackButton from '../components/BackButton'
import { isOrganizer, useSession } from '../lib/useSession'

const SLIDE_MS = 5000
const POLL_MS = 10000
const RESIGN_MS = 45 * 60 * 1000 // signed URLs last 1 h; refresh well before

/** Full-screen live slideshow for the room's screen. */
export default function WallPage({ code }: { code: string }) {
  const [event, setEvent] = useState<EventRow | null>(null)
  const [notFound, setNotFound] = useState(false)
  const [current, setCurrent] = useState<Photo | null>(null)
  const [previous, setPrevious] = useState<Photo | null>(null)
  const [count, setCount] = useState(0)
  const [qr, setQr] = useState('')
  const [idle, setIdle] = useState(false)
  const [ownerId, setOwnerId] = useState<string | null>(null)
  const session = useSession()

  // Mutable slideshow state (no re-render needed)
  const all = useRef<Photo[]>([]) // every visible photo, newest first
  const priority = useRef<Photo[]>([]) // just arrived: shown next
  const cursor = useRef(0)
  const currentId = useRef<string | null>(null)
  const shown = useRef<Photo | null>(null)

  // 1. Join the party
  useEffect(() => {
    joinEvent(code)
      .then(async (id) => {
        if (!id) return setNotFound(true)
        const { data } = await supabase.from('events').select('id, name, event_date, code, owner_id').eq('id', id).single()
        if (data) {
          setEvent(data)
          setOwnerId(data.owner_id)
        }
      })
      .catch((err) => console.error(err))
    QRCode.toDataURL(guestLink(code), { width: 400, margin: 1 }).then(setQr).catch(() => {})
  }, [code])

  // 2. Photos: initial load, realtime inserts, polling fallback, URL refresh
  useEffect(() => {
    if (!event) return
    let stopped = false

    async function fetchRows(): Promise<PhotoRow[]> {
      const { data, error } = await supabase
        .from('photos')
        .select('id, event_id, path, created_at, hidden')
        .eq('event_id', event!.id)
        .eq('hidden', false)
        .order('created_at', { ascending: false })
      if (error) throw error
      return data
    }

    // Merge rows into the list; unseen ones jump the queue
    async function sync(resignAll = false) {
      try {
        const rows = await fetchRows()
        if (stopped) return
        const known = new Map(all.current.map((p) => [p.id, p]))
        const fresh = rows.filter((r) => !known.has(r.id))
        const signed = await withSignedUrls(resignAll ? rows : fresh)
        const byId = new Map(signed.map((p) => [p.id, p]))
        const firstLoad = all.current.length === 0
        all.current = rows
          .map((r) => byId.get(r.id) ?? known.get(r.id))
          .filter((p): p is Photo => !!p)
        if (!firstLoad) {
          for (const p of signed) if (!known.has(p.id)) enqueue(p)
        }
        // Drop deleted / hidden photos from the priority queue
        const visible = new Set(all.current.map((p) => p.id))
        priority.current = priority.current.filter((p) => visible.has(p.id))
        setCount(all.current.length)
      } catch (err) {
        console.error(err) // keep going: the wall must not die on a blip
      }
    }

    function enqueue(p: Photo) {
      if (p.id === currentId.current || priority.current.some((q) => q.id === p.id)) return
      priority.current.push(p)
    }

    sync()
    const channel = supabase
      .channel(`wall-${event.id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'photos', filter: `event_id=eq.${event.id}` },
        () => sync(),
      )
      .subscribe()
    const poll = setInterval(() => sync(), POLL_MS)
    const resign = setInterval(() => sync(true), RESIGN_MS)

    return () => {
      stopped = true
      clearInterval(poll)
      clearInterval(resign)
      supabase.removeChannel(channel)
    }
  }, [event])

  // 3. Slideshow tick: priority queue first, then cycle through everything
  useEffect(() => {
    if (!event) return
    let stopped = false

    async function next() {
      let photo = priority.current.shift()
      if (!photo) {
        const list = all.current
        if (list.length === 0) return
        cursor.current = cursor.current % list.length
        photo = list[cursor.current++]
        if (list.length > 1 && photo.id === currentId.current) {
          photo = list[cursor.current++ % list.length]
        }
      } else {
        cursor.current = 0 // after a new photo, restart from the newest
      }
      // Preload so the crossfade never shows a half-loaded image
      try {
        const img = new Image()
        img.src = photo.url
        await img.decode()
      } catch {
        return // broken/expired URL: skip, next tick will move on
      }
      if (stopped) return
      setPrevious(shown.current)
      setCurrent(photo)
      shown.current = photo
      currentId.current = photo.id
    }

    next()
    const t = setInterval(next, SLIDE_MS)
    // When idle on an empty wall, show the first photo as soon as it lands
    const fast = setInterval(() => {
      if (!currentId.current && (priority.current.length || all.current.length)) next()
    }, 1000)
    return () => {
      stopped = true
      clearInterval(t)
      clearInterval(fast)
    }
  }, [event])

  // 4. Hide the cursor + controls after 3 s idle
  useEffect(() => {
    let timer = setTimeout(() => setIdle(true), 3000)
    const wake = () => {
      setIdle(false)
      clearTimeout(timer)
      timer = setTimeout(() => setIdle(true), 3000)
    }
    window.addEventListener('mousemove', wake)
    window.addEventListener('touchstart', wake)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('mousemove', wake)
      window.removeEventListener('touchstart', wake)
    }
  }, [])

  // 5. Keep the screen awake (re-acquire when the tab becomes visible again)
  useEffect(() => {
    let lock: WakeLockSentinel | null = null
    const acquire = async () => {
      try {
        if ('wakeLock' in navigator && document.visibilityState === 'visible') {
          lock = await navigator.wakeLock.request('screen')
        }
      } catch {
        /* not supported or refused: fine */
      }
    }
    acquire()
    document.addEventListener('visibilitychange', acquire)
    return () => {
      document.removeEventListener('visibilitychange', acquire)
      lock?.release().catch(() => {})
    }
  }, [])

  function fullscreen() {
    document.documentElement.requestFullscreen?.().catch(() => {})
  }

  if (notFound) {
    return (
      <main className="wall">
        <div className="wall-empty">
          <Blobs />
          <h1 className="headline">Soirée introuvable</h1>
        </div>
      </main>
    )
  }

  return (
    <main className={`wall${idle ? ' idle' : ''}`}>
      {previous && (
        <div key={previous.id + '-prev'} className="wall-slide">
          <div className="wall-frame">
            <img className="wall-photo" src={previous.url} alt="" />
            <span className="stamp wall-stamp">{stamp(previous.created_at, true)}</span>
          </div>
        </div>
      )}
      {current && (
        <div key={current.id} className="wall-slide fade-in">
          <div className="wall-frame">
            <img className="wall-photo" src={current.url} alt="" />
            <span className="stamp wall-stamp">{stamp(current.created_at, true)}</span>
          </div>
        </div>
      )}

      {!current && event && (
        <div className="wall-empty">
          <Blobs />
          <Logo className="wall-logo" />
          <h1 className="headline">{event.name}</h1>
          {qr && <img className="wall-empty-qr" src={qr} alt="QR code de la soirée" />}
          <p>La pellicule est vide. Scannez ce QR code et envoyez la première photo.</p>
        </div>
      )}

      {event && current && (
        <aside className="wall-corner">
          {qr && <img src={qr} alt="QR code de la soirée" />}
          <p>
            <strong>{event.name}</strong>
            Scannez pour envoyer vos photos
            <span className="wall-count">{count} photo{count > 1 ? 's' : ''}</span>
          </p>
        </aside>
      )}

      <BackButton
        className="wall-back"
        fallback={
          event && isOrganizer(session) && session!.user.id === ownerId ? `#/admin/${event.id}` : `#/e/${code}`
        }
      />
      <button className="btn wall-fs" onClick={fullscreen}>Plein écran</button>
    </main>
  )
}
