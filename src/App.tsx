import { useHashPath } from './lib/router'
import GuestPage from './pages/GuestPage'

export default function App() {
  const path = useHashPath()

  const guest = path.match(/^\/e\/([^/]+)\/?$/)
  if (guest) return <GuestPage code={decodeURIComponent(guest[1])} />

  return (
    <main className="page center">
      <h1>Pellicule</h1>
      <p>L'appareil photo jetable de la soirée.</p>
      <p className="muted">Ouvrez le lien de votre soirée pour participer.</p>
    </main>
  )
}
