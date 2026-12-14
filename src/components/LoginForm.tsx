import { useState } from 'react'
import { supabase } from '../lib/supabase'

/** Organizer email + password login, with a "create account" switch. */
export default function LoginForm() {
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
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
      setError('Compte créé : confirmez votre e-mail puis connectez-vous.')
      setMode('login')
    }
  }

  return (
    <form className="form" onSubmit={onSubmit}>
      <p className="form-intro">
        {mode === 'login'
          ? 'Connectez-vous pour créer une soirée et gérer ses photos.'
          : 'Créez votre compte organisateur. Vos invités, eux, n’ont besoin d’aucun compte.'}
      </p>
      <label>
        E-mail
        <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </label>
      <label>
        Mot de passe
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
        {busy ? '…' : mode === 'login' ? 'Se connecter' : 'Créer mon compte'}
      </button>
      {error && <p className="status error">{error}</p>}
      <button
        type="button"
        className="link"
        onClick={() => {
          setMode(mode === 'login' ? 'signup' : 'login')
          setError('')
        }}
      >
        {mode === 'login' ? 'Pas encore de compte ? Créer un compte' : 'Déjà un compte ? Se connecter'}
      </button>
    </form>
  )
}

function friendly(msg: string): string {
  if (!navigator.onLine) return 'Pas de réseau, réessayez.'
  if (/invalid login/i.test(msg)) return 'E-mail ou mot de passe incorrect.'
  if (/already registered/i.test(msg)) return 'Ce compte existe déjà : connectez-vous.'
  if (/password/i.test(msg)) return 'Mot de passe trop court (6 caractères minimum).'
  return 'Une erreur est survenue, réessayez.'
}
