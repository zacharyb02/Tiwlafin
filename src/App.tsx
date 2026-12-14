import { useHashPath } from './lib/router'
import AdminPage from './pages/AdminPage'
import GuestPage from './pages/GuestPage'
import HomePage from './pages/HomePage'

export default function App() {
  const path = useHashPath()

  const guest = path.match(/^\/e\/([^/]+)\/?$/)
  if (guest) return <GuestPage code={decodeURIComponent(guest[1])} />

  const admin = path.match(/^\/admin\/([0-9a-f-]{36})\/?$/i)
  if (admin) return <AdminPage key={admin[1]} eventId={admin[1]} />

  return <HomePage />
}
