import { useState } from 'react'
import { supabase } from '../lib/supabase'
import QrCard from '../components/QrCard'

type Created = { name: string; code: string }

export default function HomePage() {
  const [name, setName] = useState('')
  const [date, setDate] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [created, setCreated] = useState<Created | null>(null)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    setBusy(true)
    setError('')
    const { data, error } = await supabase
      .from('events')
      .insert({ name: name.trim(), event_date: date || null })
      .select('name, code')
      .single()
    setBusy(false)
    if (error || !data) {
      console.error(error)
      setError(navigator.onLine ? 'Impossible de créer la soirée, réessayez.' : 'Pas de réseau, réessayez.')
      return
    }
    setCreated(data)
  }

  if (created) {
    return (
      <main className="page center">
        <h1 className="no-print">C'est prêt !</h1>
        <QrCard name={created.name} code={created.code} />
        <div className="actions no-print">
          <button className="btn" onClick={() => window.print()}>🖨️ Imprimer</button>
          <a className="btn secondary" href={`#/e/${created.code}`}>Voir la galerie</a>
        </div>
        <p className="no-print">
          <button className="link" onClick={() => setCreated(null)}>Créer une autre soirée</button>
        </p>
      </main>
    )
  }

  return (
    <main className="page narrow">
      <h1>Pellicule</h1>
      <p>L'appareil photo jetable de votre soirée. Créez-la, imprimez le QR code, vos invités font le reste.</p>
      <form className="form" onSubmit={onSubmit}>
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
    </main>
  )
}
