import { useState } from 'react'
import { useI18n } from '../lib/i18n'

/** Accordion: one question open at a time, smooth height transition. */
export default function Faq() {
  const { t } = useI18n()
  const [open, setOpen] = useState<number | null>(null)
  return (
    <div className="faq">
      {t.faq.map((it, i) => {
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
