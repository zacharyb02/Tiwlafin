import { Logo } from './Print'
import LangSwitch from './LangSwitch'

type Item = { label: string; onClick?: () => void; href?: string }

/** Floating pill navigation: logo, a few links, one dark CTA. */
export default function Nav({ links = [], cta }: { links?: Item[]; cta?: Item }) {
  return (
    <nav className="nav no-print">
      <a className="nav-brand" href="#/" aria-label="Tiwlafin">
        <Logo />
      </a>
      <span className="nav-spacer" />
      <div className="nav-links">
        {links.map((l) =>
          l.href ? (
            <a key={l.label} href={l.href}>
              {l.label}
            </a>
          ) : (
            <button key={l.label} type="button" onClick={l.onClick}>
              {l.label}
            </button>
          ),
        )}
      </div>
      <LangSwitch />
      {cta &&
        (cta.href ? (
          <a className="nav-cta" href={cta.href}>
            {cta.label}
          </a>
        ) : (
          <button type="button" className="nav-cta" onClick={cta.onClick}>
            {cta.label}
          </button>
        ))}
    </nav>
  )
}
