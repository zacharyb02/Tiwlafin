import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { useI18n } from '../lib/i18n'

/** Public link a guest opens for this party. */
export function guestLink(code: string) {
  return `${window.location.origin}${window.location.pathname}#/e/${code}`
}

/** Large, printable QR code + code in text (for typing it by hand). */
export default function QrCard({ name, code }: { name: string; code: string }) {
  const { t } = useI18n()
  const link = guestLink(code)
  const [src, setSrc] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    QRCode.toDataURL(link, { width: 800, margin: 1, errorCorrectionLevel: 'M', color: { dark: '#292524' } })
      .then(setSrc)
      .catch(() => setSrc(''))
  }, [link])

  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      window.prompt(t.copyPrompt, link)
    }
  }

  return (
    <section className="qr-card">
      <span className="join-icon no-print" aria-hidden />
      <h2 className="qr-name">{name}</h2>
      <p className="qr-hint">{t.qrHint}</p>
      <div className="qr-frame">{src && <img className="qr" src={src} alt={t.qrAlt} />}</div>
      <p className="qr-code">
        {t.orTypeCode} <strong>{code}</strong>
      </p>
      <button type="button" className="link no-print" onClick={copy}>
        {copied ? t.linkCopied : t.copyLink}
      </button>
    </section>
  )
}
