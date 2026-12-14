import { useEffect, useRef, useState } from 'react'
import type { Photo } from '../lib/supabase'
import { downloadPhoto } from '../lib/download'
import { useI18n } from '../lib/i18n'
import { stamp } from './Print'

/** Full-screen photo viewer: arrows / swipe to browse, download the current photo. */
export default function Lightbox({
  photos,
  index,
  party,
  onIndex,
  onClose,
}: {
  photos: Photo[]
  index: number
  party: string
  onIndex: (i: number) => void
  onClose: () => void
}) {
  const { t, lang } = useI18n()
  const ref = useRef<HTMLDialogElement>(null)
  const touchX = useRef<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const photo = photos[index]
  const go = (d: number) => {
    setError('')
    onIndex((index + d + photos.length) % photos.length)
  }

  useEffect(() => {
    ref.current?.showModal()
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  async function onDownload() {
    setBusy(true)
    setError('')
    try {
      await downloadPhoto(party, photo)
    } catch (err) {
      console.error(err)
      setError(navigator.onLine ? t.downloadFailed : t.noNetwork)
    }
    setBusy(false)
  }

  if (!photo) return null

  return (
    <dialog
      ref={ref}
      className="lightbox"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return
        const dx = e.changedTouches[0].clientX - touchX.current
        touchX.current = null
        if (Math.abs(dx) > 50 && photos.length > 1) go(dx < 0 ? 1 : -1)
      }}
    >
      <div className="lightbox-top">
        <span className="lightbox-time hand">{stamp(photo.created_at, true, lang)}</span>
        <button type="button" className="lightbox-close" onClick={onClose} aria-label={t.close}>
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      <img key={photo.id} className="lightbox-img" src={photo.url} alt="" />

      {photos.length > 1 && (
        <>
          <button type="button" className="lightbox-nav prev" onClick={() => go(-1)} aria-label={t.previous}>
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
              <path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button type="button" className="lightbox-nav next" onClick={() => go(1)} aria-label={t.next}>
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
              <path d="M9 5l7 7-7 7" stroke="currentColor" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </>
      )}

      <div className="lightbox-bottom">
        {error && <p className="lightbox-error">{error}</p>}
        <button type="button" className="btn btn-coral" onClick={onDownload} disabled={busy}>
          <DownloadIcon /> {busy ? '…' : t.download}
        </button>
        {photos.length > 1 && (
          <span className="lightbox-count">
            {index + 1} / {photos.length}
          </span>
        )}
      </div>
    </dialog>
  )
}

export function DownloadIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5M5 19h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
