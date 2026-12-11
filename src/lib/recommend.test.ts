import { describe, expect, it } from 'vitest'
import { score, signalsFor, timeSlot } from './recommend'

const prefs = {
  categories: ['music' as const], languages: ['en', 'my'], group_size: 'small' as const,
  availability: ['weekday_evening'], beginner_friendly_only: false,
}
// Wednesday 2026-12-16 18:00 local
const evening = new Date(2026, 11, 16, 18, 0).toISOString()
const act = { id: 'a', category: 'music' as const, languages: ['th', 'en'], beginner_friendly: true, capacity: 6, starts_at: evening }

describe('recommendations', () => {
  it('explains every overlap with the viewer', () => {
    const kinds = signalsFor(act, prefs, 2).map((s) => s.kind)
    expect(kinds).toEqual(['buddies', 'interest', 'language', 'beginner', 'size', 'time'])
    expect(signalsFor(act, prefs).find((s) => s.kind === 'language')).toEqual({ kind: 'language', codes: ['en'] })
  })
  it('ranks matching activities above unrelated ones', () => {
    const other = { ...act, id: 'b', category: 'sports' as const, languages: ['zh'], capacity: 40 }
    expect(score(act, prefs)).toBeGreaterThan(score(other, prefs))
  })
  it('excludes non-beginner activities when the viewer asks for beginner-friendly only', () => {
    expect(score({ ...act, beginner_friendly: false }, { ...prefs, beginner_friendly_only: true })).toBe(-1)
  })
  it('classifies weekend and weekday slots', () => {
    expect(timeSlot(new Date(2026, 11, 19, 10).toISOString())).toBe('weekend')
    expect(timeSlot(new Date(2026, 11, 17, 9).toISOString())).toBe('weekday_morning')
  })
  it('works without preferences', () => {
    expect(signalsFor(act, null)).toEqual([])
  })
})
