import { useEffect, useState } from 'react'
import { supabase, type EventRow } from '../lib/supabase'
import { isOrganizer, useSession } from '../lib/useSession'
import { useReveal } from '../lib/useReveal'
import { useI18n } from '../lib/i18n'
import LoginForm from '../components/LoginForm'
import Nav from '../components/Nav'
import Faq from '../components/Faq'
import { Blobs, Logo } from '../components/Print'

export default function HomePage() {
  const { t, locale } = useI18n()
  const session = useSession()
  const [name, setName] = useState('')
  const [date, setDate] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<'createFailed' | 'noNetworkLater' | null>(null)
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
    setError(null)
    const { data, error } = await supabase
      .from('events')
      .insert({ name: name.trim(), event_date: date || null })
      .select('id')
      .single()
    setBusy(false)
    if (error || !data) {
      console.error(error)
      setError(navigator.onLine ? 'createFailed' : 'noNetworkLater')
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
  const formatDate = (d: string) =>
    new Date(d + 'T12:00:00').toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <main className="home">
      <Nav
        links={[
          { label: t.navJoin, onClick: () => scrollTo('join') },
          { label: t.navFaq, onClick: () => scrollTo('faq') },
        ]}
        cta={{ label: userId ? t.myParties : t.navOrganize, onClick: () => scrollTo('organizer') }}
      />

      <header className="hero">
        <Blobs />
        <h1 className="headline hero-title">
          {t.heroTitleA} <span className="hand">{t.heroTitleHand}</span>
        </h1>
        <p className="hero-sub">{t.heroSub}</p>
        <div className="hero-ctas">
          <button className="btn btn-coral" onClick={() => scrollTo('organizer')}>
            {t.createParty}
          </button>
          <button className="btn btn-ghost" onClick={() => scrollTo('join')}>
            {t.haveCode}
          </button>
        </div>
      </header>

      <section id="join" className="join-section reveal">
        <span className="join-icon" aria-hidden />
        <h2 className="section-title">{t.guestTitle}</h2>
        <p className="muted">{t.guestHint}</p>
        <form className="pill-form" onSubmit={onJoin}>
          <label htmlFor="code" className="visually-hidden">
            {t.partyCode}
          </label>
          <input
            id="code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder={t.codePlaceholder}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
          />
          <button className="btn btn-dark" disabled={!code.trim()}>
            {t.join}
          </button>
        </form>
      </section>

      <section id="organizer" className="organizer reveal">
        {session === undefined ? null : !userId ? (
          <div className="panel">
            <h2 className="section-title">{t.organizeTitle}</h2>
            <LoginForm />
          </div>
        ) : (
          <>
            {events.length > 0 && (
              <div className="my-events-block">
                <h2 className="section-title">{t.myParties}</h2>
                <ul className="scenario-scroll">
                  {events.map((ev) => (
                    <li key={ev.id}>
                      <a className="scenario-card" href={`#/admin/${ev.id}`}>
                        <span className="scenario-time">{ev.event_date ? formatDate(ev.event_date) : t.noDate}</span>
                        <span className="scenario-name">{ev.name}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="panel">
              <h2 className="section-title">{t.newParty}</h2>
              <form className="form" onSubmit={onCreate}>
                <label>
                  {t.partyName}
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t.partyNamePlaceholder}
                    required
                    maxLength={80}
                  />
                </label>
                <label>
                  {t.date}
                  <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                </label>
                <button className="btn btn-coral" disabled={busy || !name.trim()}>
                  {busy ? t.creating : t.createThisParty}
                </button>
                {error && <p className="status error">{t[error]}</p>}
              </form>
            </div>

            <p className="signout">
              <button className="link" onClick={() => supabase.auth.signOut()}>
                {t.signOut}
              </button>
            </p>
          </>
        )}
      </section>

      <section id="faq" className="faq-section reveal">
        <h2 className="section-title">{t.faqTitle}</h2>
        <Faq />
      </section>

      <footer className="footer">
        <Logo />
        <span className="hand">{t.footerTagline}</span>
      </footer>
    </main>
  )
}
