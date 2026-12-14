import { useEffect, useState } from 'react'
import { supabase, type EventRow } from '../lib/supabase'
import { isOrganizer, useSession } from '../lib/useSession'
import LoginForm from '../components/LoginForm'

export default function HomePage() {
  const session = useSession()
  const [name, setName] = useState('')
  const [date, setDate] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [events, setEvents] = useState<EventRow[]>([])

  const userId = isOrganizer(session) ? session!.user.id : null

  // My parties
  useEffect(() => {
    if (!userId) return
    supabase
      .from('events')
      .select('id, name, event_date, code')
      .eq('owner_id', userId)
      .order('created_at', { ascending: false })
      .then(({ data }) => setEvents(data ?? []))
  }, [userId])

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    setBusy(true)
    setError('')
    const { data, error } = await supabase
      .from('events')
      .insert({ name: name.trim(), event_date: date || null })
      .select('id')
      .single()
    setBusy(false)
    if (error || !data) {
      console.error(error)
      setError(navigator.onLine ? 'Impossible de créer la soirée, réessayez.' : 'Pas de réseau, réessayez.')
      return
    }
    window.location.hash = `#/admin/${data.id}`
  }

  if (session === undefined) {
    return <main className="page center"><p className="muted">Chargement…</p></main>
  }

  return (
    <main className="page narrow">
      <h1>Pellicule</h1>
      <p>L'appareil photo jetable de votre soirée. Créez-la, imprimez le QR code, vos invités font le reste.</p>

      {!userId ? (
        <LoginForm />
      ) : (
        <>
          <form className="form" onSubmit={onSubmit}>
            <h2>Nouvelle soirée</h2>
            <label>
              Nom de la soirée
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Les 30 ans de Léa"
                required
                maxLength={80}
              />
            </label>
            <label>
              Date
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </label>
            <button className="btn" disabled={busy || !name.trim()}>
              {busy ? 'Création…' : 'Créer la soirée'}
            </button>
            {error && <p className="status error">{error}</p>}
          </form>

          {events.length > 0 && (
            <section className="my-events">
              <h2>Mes soirées</h2>
              <ul>
                {events.map((ev) => (
                  <li key={ev.id}>
                    <a href={`#/admin/${ev.id}`}>
                      {ev.name}
                      {ev.event_date && <span className="muted"> · {ev.event_date}</span>}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <p className="center">
            <button className="link" onClick={() => supabase.auth.signOut()}>Se déconnecter</button>
          </p>
        </>
      )}
    </main>
  )
}
