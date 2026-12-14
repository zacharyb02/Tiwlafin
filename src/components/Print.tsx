import type { ReactNode } from 'react'
import type { Photo } from '../lib/supabase'

/** Film-camera style date stamp: "22:41" or "'26 12 14  22:41". */
export function stamp(iso: string, withDate = false): string {
  const d = new Date(iso)
  const p = (n: number) => String(n).padStart(2, '0')
  const time = `${p(d.getHours())}:${p(d.getMinutes())}`
  if (!withDate) return time
  return `'${String(d.getFullYear()).slice(2)} ${p(d.getMonth() + 1)} ${p(d.getDate())}  ${time}`
}

/** A photo as a white-bordered print, date-stamped in the corner. */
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
        <span className="stamp">{stamp(photo.created_at)}</span>
      </div>
      {children}
    </figure>
  )
}

export function CameraIcon({ size = 56 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden>
      <path
        d="M17 10h14l3 5h6a3 3 0 0 1 3 3v19a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V18a3 3 0 0 1 3-3h6l3-5Z"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <circle cx="24" cy="26.5" r="7.5" stroke="currentColor" strokeWidth="3.2" />
    </svg>
  )
}
