import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

/** Public link a guest opens for this party. */
export function guestLink(code: string) {
  return `${window.location.origin}${window.location.pathname}#/e/${code}`
}

/** Large, printable QR code + link + code in text (for typing it by hand). */
export default function QrCard({ name, code }: { name: string; code: string }) {
  const link = guestLink(code)
  const [src, setSrc] = useState('')

  useEffect(() => {
    QRCode.toDataURL(link, { width: 800, margin: 1, errorCorrectionLevel: 'M' })
      .then(setSrc)
      .catch(() => setSrc(''))
  }, [link])

  return (
    <section className="qr-card">
      <h2>{name}</h2>
      <p className="qr-hint">Scannez pour partager vos photos 📷</p>
      {src && <img className="qr" src={src} alt={`QR code vers ${link}`} />}
      <p className="qr-link">
        <a href={link}>{link}</a>
      </p>
      <p className="qr-code">
        Code : <strong>{code}</strong>
      </p>
    </section>
  )
}
