import { useEffect, useState } from 'react'

// Number of in-app navigations: lets "Retour" use history only when it stays inside the app
// (a guest arriving from the QR code has no previous page here).
let inAppSteps = 0
let goingBack = false
window.addEventListener('hashchange', () => {
  if (goingBack) {
    goingBack = false
    inAppSteps = Math.max(0, inAppSteps - 1)
  } else {
    inAppSteps++
  }
})

/** Minimal hash router: returns the path after '#', e.g. '/e/abc123'. */
export function useHashPath(): string {
  const read = () => window.location.hash.replace(/^#/, '') || '/'
  const [path, setPath] = useState(read)
  useEffect(() => {
    const onChange = () => setPath(read())
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return path
}

/** Go back inside the app, or to `fallback` (a hash like '#/') when there is nowhere to go back to. */
export function goBack(fallback: string) {
  // Leaving the wall: drop full screen so the next page looks normal
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
  if (inAppSteps > 0) {
    goingBack = true
    window.history.back()
  } else {
    window.location.hash = fallback
  }
}
