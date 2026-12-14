import { useState } from 'react'

const ITEMS: { q: string; a: string }[] = [
  {
    q: 'Mes invités doivent-ils installer une application ?',
    a: 'Non. Ils scannent le QR code avec l’appareil photo de leur téléphone, la page s’ouvre, ils prennent une photo. Aucun compte, aucun téléchargement.',
  },
  {
    q: 'Qui peut voir les photos ?',
    a: 'Seulement les personnes qui ont le lien ou le code de la soirée. Les photos d’une soirée sont invisibles depuis une autre, et le lien d’une photo seul ne suffit pas pour l’ouvrir.',
  },
  {
    q: 'Puis-je retirer une photo ?',
    a: 'Oui. Depuis votre espace organisateur, chaque photo a un bouton « Supprimer ». Les invités, eux, ne peuvent rien supprimer.',
  },
  {
    q: 'Comment afficher les photos sur un écran ?',
    a: 'Ouvrez « Le mur » depuis votre espace sur l’ordinateur relié à l’écran, puis passez en plein écran. Les nouvelles photos apparaissent toutes seules.',
  },
]

/** Accordion: one question open at a time, smooth height transition. */
export default function Faq() {
  const [open, setOpen] = useState<number | null>(null)
  return (
    <div className="faq">
      {ITEMS.map((it, i) => {
        const isOpen = open === i
        return (
          <div key={i} className={`faq-item${isOpen ? ' open' : ''}`}>
            <h3>
              <button
                type="button"
                className="faq-q"
                aria-expanded={isOpen}
                aria-controls={`faq-a-${i}`}
                onClick={() => setOpen(isOpen ? null : i)}
              >
                <span>{it.q}</span>
                <span className="faq-plus" aria-hidden />
              </button>
            </h3>
            <div id={`faq-a-${i}`} className="faq-a" role="region">
              <div className="faq-a-inner">
                <p>{it.a}</p>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
