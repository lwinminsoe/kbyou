import type { Activity, ComfortPrefs } from './domain'

export type Signal =
  | { kind: 'interest' }
  | { kind: 'language'; codes: string[] }
  | { kind: 'beginner' }
  | { kind: 'size' }
  | { kind: 'time' }
  | { kind: 'buddies'; count: number }

type Prefs = Pick<ComfortPrefs, 'categories' | 'languages' | 'group_size' | 'availability' | 'beginner_friendly_only'>
type Act = Pick<Activity, 'id' | 'category' | 'languages' | 'beginner_friendly' | 'capacity' | 'starts_at'>

const sizeFits = (size: Prefs['group_size'], capacity: number) =>
  size === 'any' || (size === 'small' && capacity <= 6) || (size === 'medium' && capacity > 6 && capacity <= 15) || (size === 'large' && capacity > 15)

export function timeSlot(iso: string) {
  const d = new Date(iso)
  const day = d.getDay()
  if (day === 0 || day === 6) return 'weekend'
  const h = d.getHours()
  return h < 12 ? 'weekday_morning' : h < 17 ? 'weekday_afternoon' : 'weekday_evening'
}

/** Explainable comfort signals for one activity, relative to the viewer's own preferences. */
export function signalsFor(a: Act, prefs: Prefs | null, buddiesGoing = 0): Signal[] {
  const out: Signal[] = []
  if (buddiesGoing > 0) out.push({ kind: 'buddies', count: buddiesGoing })
  if (!prefs) return out
  if (prefs.categories.includes(a.category)) out.push({ kind: 'interest' })
  const shared = a.languages.filter((l) => prefs.languages.includes(l))
  if (shared.length) out.push({ kind: 'language', codes: shared })
  if (a.beginner_friendly) out.push({ kind: 'beginner' })
  if (prefs.group_size !== 'any' && sizeFits(prefs.group_size, a.capacity)) out.push({ kind: 'size' })
  if (prefs.availability.includes(timeSlot(a.starts_at))) out.push({ kind: 'time' })
  return out
}

export function score(a: Act, prefs: Prefs | null, buddiesGoing = 0) {
  if (prefs?.beginner_friendly_only && !a.beginner_friendly) return -1
  const weights: Record<Signal['kind'], number> = { buddies: 5, interest: 4, language: 2, beginner: 1, size: 1, time: 2 }
  return signalsFor(a, prefs, buddiesGoing).reduce((s, sig) => s + weights[sig.kind], 0)
}
