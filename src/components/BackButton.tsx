import { goBack } from '../lib/router'

/** Pill "Retour" button: previous in-app page, or `fallback` when the visit started here. */
export default function BackButton({ fallback, className = '' }: { fallback: string; className?: string }) {
  return (
    <button type="button" className={`back-btn no-print ${className}`} onClick={() => goBack(fallback)}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      Retour
    </button>
  )
}
