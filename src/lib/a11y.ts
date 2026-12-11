import type { KeyboardEvent } from 'react'

/**
 * Arrow-key / Home / End navigation for a tablist or radiogroup (WAI-ARIA pattern).
 * Attach to the container's onKeyDown; give the selected item tabIndex 0 and the rest -1.
 * Moving also selects (automatic activation), like native radio buttons.
 */
export function rovingKeyDown(e: KeyboardEvent<HTMLElement>) {
  const next: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }
  if (!(e.key in next) && e.key !== 'Home' && e.key !== 'End') return
  const items = [...e.currentTarget.querySelectorAll<HTMLElement>('[role=tab],[role=radio]')]
  const i = items.indexOf(document.activeElement as HTMLElement)
  if (i < 0) return
  e.preventDefault()
  const n = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : (i + next[e.key] + items.length) % items.length
  items[n].focus()
  items[n].click()
}

/** Keeps Tab / Shift+Tab inside `el` (for full-screen panels that act as modal dialogs). */
export function trapTab(e: KeyboardEvent<HTMLElement>) {
  if (e.key !== 'Tab') return
  const f = [...e.currentTarget.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex="0"]')]
  if (!f.length) return
  const first = f[0], last = f[f.length - 1]
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
}
