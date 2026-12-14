import type { ReactNode } from 'react'
import type { Photo } from '../lib/supabase'

/** Time label: "22:41", or "14 déc. · 22:41" with the date. */
export function stamp(iso: string, withDate = false): string {
  const d = new Date(iso)
  const time = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
  if (!withDate) return time
  return `${d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}, ${time}`
}

/** A photo as a softly tilted print, signed with the time like a diary note. */
export default function Print({
  photo,
  fresh = false,
  children,
}: {
  photo: Photo
  fresh?: boolean
  children?: ReactNode
}) {
  return (
    <figure className={`print${fresh ? ' developing' : ''}`}>
      <div className="print-image">
        <img src={photo.url} alt="" loading="lazy" />
      </div>
      <figcaption className="signature">
        <span className="sig-line" aria-hidden />
        <span className="sig-text">{stamp(photo.created_at)}</span>
        {children}
      </figcaption>
    </figure>
  )
}

export function CameraIcon({ size = 52 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden>
      <path
        d="M17 10h14l3 5h6a3 3 0 0 1 3 3v19a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V18a3 3 0 0 1 3-3h6l3-5Z"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <circle cx="24" cy="26.5" r="7.5" stroke="currentColor" strokeWidth="2.6" />
    </svg>
  )
}

/** Small circular coral logo with a white dot. */
export function Logo() {
  return <span className="logo" aria-hidden />
}

/** Global analog grain (fixed, non-interactive). */
export function Grain() {
  return <div className="grain" aria-hidden />
}

/** Soft blurred background blobs, floating slowly. */
export function Blobs() {
  return (
    <div className="blobs" aria-hidden>
      <span className="blob blob-peach" />
      <span className="blob blob-lavender" />
    </div>
  )
}
