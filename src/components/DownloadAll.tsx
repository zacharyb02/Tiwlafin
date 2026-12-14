import { useState } from 'react'
import type { Photo } from '../lib/supabase'
import { downloadAll } from '../lib/download'
import { useI18n } from '../lib/i18n'
import { DownloadIcon } from './Lightbox'

/** "Download all (N)": every photo of the party in one .zip. */
export default function DownloadAll({ party, photos }: { party: string; photos: Photo[] }) {
  const { t } = useI18n()
  const [done, setDone] = useState<number | null>(null)
  const [error, setError] = useState('')

  async function run() {
    setError('')
    setDone(0)
    try {
      await downloadAll(party, photos, setDone)
    } catch (err) {
      console.error(err)
      setError(navigator.onLine ? t.downloadFailed : t.noNetwork)
    }
    setDone(null)
  }

  if (photos.length === 0) return null
  return (
    <div className="download-all no-print">
      <button type="button" className="btn btn-ghost" onClick={run} disabled={done !== null}>
        <DownloadIcon />
        {done !== null ? t.zipping(done, photos.length) : t.downloadAll(photos.length)}
      </button>
      {error && <p className="status error">{error}</p>}
    </div>
  )
}
