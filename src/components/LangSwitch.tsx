import { useI18n, type Lang } from '../lib/i18n'

/** Two-option pill: FR · EN. */
export default function LangSwitch({ className = '' }: { className?: string }) {
  const { t, lang, setLang } = useI18n()
  const opt = (l: Lang, label: string) => (
    <button
      type="button"
      className={lang === l ? 'on' : ''}
      aria-pressed={lang === l}
      lang={l}
      onClick={() => setLang(l)}
    >
      {label}
    </button>
  )
  return (
    <div className={`lang-switch no-print ${className}`} role="group" aria-label={t.langLabel}>
      {opt('fr', 'FR')}
      {opt('en', 'EN')}
    </div>
  )
}
