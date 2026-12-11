import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { useI18n } from '../lib/i18n'

/** Native <dialog>: focus trapping, Esc to close and inert background come from the platform. */
export function Dialog({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const { tx } = useI18n()
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) {
      d.showModal()
      // showModal() focuses the first focusable element (the Close button). Put keyboard users in the first field instead.
      d.querySelector<HTMLElement>('.dialog-body :is(input, textarea, select)')?.focus()
    }
    if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="dialog-title"
      className="m-auto w-[min(92vw,520px)] rounded-card border-[1.5px] border-ink bg-paper p-0 text-ink shadow-lift backdrop:bg-ink/40 open:animate-[dialog-in_0.25s_cubic-bezier(0.16,1,0.3,1)]">
      <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
        <h2 id="dialog-title" className="text-xl font-bold">{title}</h2>
        <button type="button" onClick={onClose} aria-label={tx('Close', 'ปิด')} className="-mr-2 flex size-10 items-center justify-center rounded-full text-ink-3 hover:bg-sand hover:text-ink"><X className="size-5" /></button>
      </div>
      <div className="dialog-body px-6 py-5">{open && children}</div>
    </dialog>
  )
}
