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
  const [code, setCode] = useState('')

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

  async function onCreate(e: React.FormEvent) {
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
      setError(navigator.onLine ? 'La soirée n’a pas pu être créée. Réessayez.' : 'Pas de réseau. Réessayez une fois connecté.')
      return
    }
    window.location.hash = `#/admin/${data.id}`
  }

  function onJoin(e: React.FormEvent) {
    e.preventDefault()
    const c = code.trim().toLowerCase()
    if (c) window.location.hash = `#/e/${encodeURIComponent(c)}`
  }

  return (
    <main className="home">
      <header className="band band-home">
        <h1 className="display brand-title">Tiwlafin</h1>
        <p className="tagline">
          L'appareil photo jetable de votre soirée. Chaque invité photographie avec son téléphone, et vous retrouvez
          toute la soirée au même endroit.
        </p>
      </header>

      <div className="home-body">
        <form className="join" onSubmit={onJoin}>
          <label htmlFor="code">Vous êtes invité ? Entrez le code de la soirée</label>
          <div className="join-row">
            <input
              id="code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="ex. 21f4e99897"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
            />
            <button className="btn" disabled={!code.trim()}>Rejoindre</button>
          </div>
        </form>

        <section className="organizer">
          {session === undefined ? null : !userId ? (
            <>
              <h2 className="section-title">Vous organisez ?</h2>
              <LoginForm />
            </>
          ) : (
            <>
              <h2 className="section-title">Nouvelle soirée</h2>
              <form className="form" onSubmit={onCreate}>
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
                <>
                  <h2 className="section-title">Mes soirées</h2>
                  <ul className="my-events">
                    {events.map((ev) => (
                      <li key={ev.id}>
                        <a href={`#/admin/${ev.id}`}>
                          <span className="ev-name">{ev.name}</span>
                          {ev.event_date && <span className="ev-date">{formatDate(ev.event_date)}</span>}
                        </a>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              <p className="signout">
                <button className="link" onClick={() => supabase.auth.signOut()}>Se déconnecter</button>
              </p>
            </>
          )}
        </section>
      </div>
    </main>
  )
}

function formatDate(d: string) {
  return new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
}
