import { useEffect, useState } from 'react'
import { supabase, type EventRow } from '../lib/supabase'
import { isOrganizer, useSession } from '../lib/useSession'
import { useReveal } from '../lib/useReveal'
import LoginForm from '../components/LoginForm'
import Nav from '../components/Nav'
import Faq from '../components/Faq'
import { Blobs, Logo } from '../components/Print'

export default function HomePage() {
  const session = useSession()
  const [name, setName] = useState('')
  const [date, setDate] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [events, setEvents] = useState<EventRow[]>([])
  const [code, setCode] = useState('')

  const userId = isOrganizer(session) ? session!.user.id : null
  useReveal([session, events.length])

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

  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })

  return (
    <main className="home">
      <Nav
        links={[
          { label: 'Rejoindre', onClick: () => scrollTo('join') },
          { label: 'Questions', onClick: () => scrollTo('faq') },
        ]}
        cta={{ label: userId ? 'Mes soirées' : 'Organiser', onClick: () => scrollTo('organizer') }}
      />

      <header className="hero">
        <Blobs />
        <h1 className="headline hero-title">
          L'appareil photo jetable de votre <span className="hand">soirée</span>
        </h1>
        <p className="hero-sub">
          Chaque invité photographie avec son téléphone, sans application ni compte. Vous retrouvez toute la soirée au
          même endroit.
        </p>
        <div className="hero-ctas">
          <button className="btn btn-coral" onClick={() => scrollTo('organizer')}>
            Créer une soirée
          </button>
          <button className="btn btn-ghost" onClick={() => scrollTo('join')}>
            J'ai un code
          </button>
        </div>
      </header>

      <section id="join" className="join-section reveal">
        <span className="join-icon" aria-hidden />
        <h2 className="section-title">Vous êtes invité ?</h2>
        <p className="muted">Entrez le code écrit sous le QR code de la soirée.</p>
        <form className="pill-form" onSubmit={onJoin}>
          <label htmlFor="code" className="visually-hidden">
            Code de la soirée
          </label>
          <input
            id="code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="ex. 21f4e99897"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
          />
          <button className="btn btn-dark" disabled={!code.trim()}>
            Rejoindre
          </button>
        </form>
      </section>

      <section id="organizer" className="organizer reveal">
        {session === undefined ? null : !userId ? (
          <div className="panel">
            <h2 className="section-title">Vous organisez ?</h2>
            <LoginForm />
          </div>
        ) : (
          <>
            {events.length > 0 && (
              <div className="my-events-block">
                <h2 className="section-title">Mes soirées</h2>
                <ul className="scenario-scroll">
                  {events.map((ev) => (
                    <li key={ev.id}>
                      <a className="scenario-card" href={`#/admin/${ev.id}`}>
                        <span className="scenario-time">{ev.event_date ? formatDate(ev.event_date) : 'Sans date'}</span>
                        <span className="scenario-name">{ev.name}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="panel">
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
                <button className="btn btn-coral" disabled={busy || !name.trim()}>
                  {busy ? 'Création…' : 'Créer la soirée'}
                </button>
                {error && <p className="status error">{error}</p>}
              </form>
            </div>

            <p className="signout">
              <button className="link" onClick={() => supabase.auth.signOut()}>
                Se déconnecter
              </button>
            </p>
          </>
        )}
      </section>

      <section id="faq" className="faq-section reveal">
        <h2 className="section-title">Questions fréquentes</h2>
        <Faq />
      </section>

      <footer className="footer">
        <Logo />
        <span className="hand">la soirée, en photos</span>
      </footer>
    </main>
  )
}

function formatDate(d: string) {
  return new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
}
