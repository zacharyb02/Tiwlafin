import type { ReactNode } from 'react'
import type { Photo } from '../lib/supabase'
import { getLang, useI18n, type Lang } from '../lib/i18n'

/** Time label: "22:41", or "14 déc., 22:41" with the date (in the chosen language). */
export function stamp(iso: string, withDate = false, lang: Lang = getLang()): string {
  const locale = lang === 'fr' ? 'fr-FR' : 'en-GB'
  const d = new Date(iso)
  const time = d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
  if (!withDate) return time
  return `${d.toLocaleDateString(locale, { day: 'numeric', month: 'short' })}, ${time}`
}

/** A photo as a softly tilted print, signed with the time like a diary note. Tap to open. */
export default function Print({
  photo,
  fresh = false,
  onOpen,
  children,
}: {
  photo: Photo
  fresh?: boolean
  onOpen?: () => void
  children?: ReactNode
}) {
  const { lang } = useI18n()
  return (
    <figure className={`print${fresh ? ' developing' : ''}`}>
      <button type="button" className="print-image" onClick={onOpen} aria-label={stamp(photo.created_at, true, lang)}>
        <img src={photo.url} alt="" loading="lazy" />
      </button>
      <figcaption className="signature">
        <span className="sig-line" aria-hidden />
        <span className="sig-text">{stamp(photo.created_at, false, lang)}</span>
        {children}
      </figcaption>
    </figure>
  )
}

export function CameraIcon({ size = 66 }: { size?: number }) {
  return (
    // Same glyph as the brand logo: solid white body, coral lens and flash dot
    <svg width={size * 1.3} height={size * 1.3} viewBox="0 0 64 64" aria-hidden>
      <rect x="10" y="13" width="9" height="5" rx="2.5" fill="#fff" />
      <path d="M24 14c0-2 1.6-3.5 3.6-3.5h9.6c2 0 3.6 1.5 4 3.5l.6 2.5H22.6Z" fill="#fff" />
      <rect x="5" y="17" width="54" height="36" rx="9" fill="#fff" />
      <circle cx="31" cy="35" r="10.5" fill="var(--coral)" />
      <circle cx="50" cy="25.5" r="3.6" fill="var(--coral)" />
    </svg>
  )
}

const BASE = import.meta.env.BASE_URL

/** Brand logo: the full lockup (camera icon + "tiwlafin"), or the icon alone. */
export function Logo({ variant = 'full', className = '' }: { variant?: 'full' | 'icon'; className?: string }) {
  return variant === 'icon' ? (
    <img className={`logo-icon ${className}`} src={`${BASE}logo-icon.png`} alt="" aria-hidden />
  ) : (
    <img className={`logo-full ${className}`} src={`${BASE}logo.png`} alt="Tiwlafin" />
  )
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
