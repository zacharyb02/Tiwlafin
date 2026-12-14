import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useI18n } from '../lib/i18n'

type ErrKey = 'confirmEmail' | 'noNetwork' | 'badLogin' | 'alreadyRegistered' | 'shortPassword' | 'genericError'

/** Organizer email + password login, with a "create account" switch. */
export default function LoginForm() {
  const { t } = useI18n()
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ErrKey | null>(null)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const creds = { email: email.trim(), password }
    const { data, error } =
      mode === 'login'
        ? await supabase.auth.signInWithPassword(creds)
        : await supabase.auth.signUp(creds)
    setBusy(false)
    if (error) {
      console.error(error)
      setError(friendly(error.message))
    } else if (mode === 'signup' && !data.session) {
      setError('confirmEmail')
      setMode('login')
    }
  }

  return (
    <form className="form" onSubmit={onSubmit}>
      <p className="form-intro">{mode === 'login' ? t.loginIntro : t.signupIntro}</p>
      <label>
        {t.email}
        <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </label>
      <label>
        {t.password}
        <input
          type="password"
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={6}
          required
        />
      </label>
      <button className="btn" disabled={busy}>
        {busy ? '…' : mode === 'login' ? t.signIn : t.signUp}
      </button>
      {error && <p className="status error">{t[error]}</p>}
      <button
        type="button"
        className="link"
        onClick={() => {
          setMode(mode === 'login' ? 'signup' : 'login')
          setError(null)
        }}
      >
        {mode === 'login' ? t.toSignup : t.toLogin}
      </button>
    </form>
  )
}

function friendly(msg: string): ErrKey {
  if (!navigator.onLine) return 'noNetwork'
  if (/invalid login/i.test(msg)) return 'badLogin'
  if (/already registered/i.test(msg)) return 'alreadyRegistered'
  if (/password/i.test(msg)) return 'shortPassword'
  return 'genericError'
}
