import { useHashPath } from './lib/router'
import { Grain } from './components/Print'
import AdminPage from './pages/AdminPage'
import GuestPage from './pages/GuestPage'
import HomePage from './pages/HomePage'
import WallPage from './pages/WallPage'

export default function App() {
  const path = useHashPath()

  // The wall stays texture-free so photos read cleanly across the room
  const wall = path.match(/^\/e\/([^/]+)\/mur\/?$/)
  if (wall) return <WallPage code={decodeURIComponent(wall[1])} />

  return (
    <>
      <Page path={path} />
      <Grain />
    </>
  )
}

function Page({ path }: { path: string }) {
  const guest = path.match(/^\/e\/([^/]+)\/?$/)
  if (guest) return <GuestPage code={decodeURIComponent(guest[1])} />

  const admin = path.match(/^\/admin\/([0-9a-f-]{36})\/?$/i)
  if (admin) return <AdminPage key={admin[1]} eventId={admin[1]} />

  return <HomePage />
}
