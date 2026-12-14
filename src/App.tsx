import { useHashPath } from './lib/router'
import GuestPage from './pages/GuestPage'
import HomePage from './pages/HomePage'

export default function App() {
  const path = useHashPath()

  const guest = path.match(/^\/e\/([^/]+)\/?$/)
  if (guest) return <GuestPage code={decodeURIComponent(guest[1])} />

  return <HomePage />
}
