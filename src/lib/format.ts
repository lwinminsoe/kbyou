import type { Lang } from './i18n'

const locale = (lang: Lang) => (lang === 'th' ? 'th-TH' : 'en-GB')

export function dayStamp(iso: string, lang: Lang) {
  const d = new Date(iso)
  return {
    weekday: d.toLocaleDateString(locale(lang), { weekday: 'short' }),
    day: d.getDate(),
    month: d.toLocaleDateString(locale(lang), { month: 'short' }),
  }
}

export function timeRange(startIso: string, endIso: string, lang: Lang) {
  const o: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit', hour12: false }
  return `${new Date(startIso).toLocaleTimeString(locale(lang), o)}–${new Date(endIso).toLocaleTimeString(locale(lang), o)}`
}

export function longDate(iso: string, lang: Lang) {
  return new Date(iso).toLocaleDateString(locale(lang), { weekday: 'long', day: 'numeric', month: 'long' })
}

export function relativeTime(iso: string, lang: Lang) {
  const diff = (new Date(iso).getTime() - Date.now()) / 1000
  const rtf = new Intl.RelativeTimeFormat(locale(lang), { numeric: 'auto' })
  const abs = Math.abs(diff)
  if (abs < 60) return rtf.format(Math.round(diff), 'second')
  if (abs < 3600) return rtf.format(Math.round(diff / 60), 'minute')
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), 'hour')
  return rtf.format(Math.round(diff / 86400), 'day')
}

export function clockTime(iso: string, lang: Lang) {
  return new Date(iso).toLocaleTimeString(locale(lang), { hour: '2-digit', minute: '2-digit', hour12: false })
}

/** Start/end of a "when" filter window in local time. */
export function whenWindow(when: 'all' | 'today' | 'tomorrow' | 'week'): [Date, Date] | null {
  if (when === 'all') return null
  const start = new Date(); start.setHours(0, 0, 0, 0)
  if (when === 'tomorrow') start.setDate(start.getDate() + 1)
  const end = new Date(start)
  end.setDate(end.getDate() + (when === 'week' ? 7 : 1))
  return [when === 'today' || when === 'week' ? new Date() : start, end]
}

/** Local datetime-input value ↔ ISO. */
export function toLocalInput(d: Date) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
