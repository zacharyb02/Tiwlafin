import { useEffect, useRef, type ReactNode } from 'react'

/** Modal warning before an irreversible action (native <dialog>: Escape closes, focus is trapped). */
export default function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  busy = false,
  error = '',
  onConfirm,
  onCancel,
}: {
  open: boolean
  title: string
  children: ReactNode
  confirmLabel: string
  busy?: boolean
  error?: string
  onConfirm: () => void
  onCancel: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      className="confirm"
      aria-labelledby="confirm-title"
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) onCancel()
      }}
    >
      <span className="confirm-icon" aria-hidden>!</span>
      <h2 id="confirm-title">{title}</h2>
      <div className="confirm-body">{children}</div>
      {error && <p className="status error">{error}</p>}
      <div className="confirm-actions">
        <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={busy} autoFocus>
          Annuler
        </button>
        <button type="button" className="btn btn-danger" onClick={onConfirm} disabled={busy}>
          {busy ? 'Suppression…' : confirmLabel}
        </button>
      </div>
    </dialog>
  )
}
