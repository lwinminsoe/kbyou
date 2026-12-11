import { clsx } from 'clsx'
import { categoryMeta, type Category } from '../lib/domain'
import { publicFileUrl } from '../lib/supabase'

/** Deterministic number from a string, so each activity keeps its own composition. */
function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return (h >>> 0) / 4294967295
}

/**
 * Original generative cover art (no stock imagery): the category icon set as an oversized
 * graphic, an overlap motif from the brand mark, and a composition seeded by the activity id.
 * An uploaded cover photo replaces it when present.
 */
export function Cover({ id, category, coverPath, className, size = 'md' }: {
  id: string; category: Category; coverPath?: string | null; className?: string; size?: 'sm' | 'md' | 'lg'
}) {
  const url = publicFileUrl('covers', coverPath)
  const meta = categoryMeta(category)
  const Icon = meta.icon
  const r = hash(id)
  const r2 = hash(id + 'b')
  if (url) {
    return <img src={url} alt="" loading="lazy" className={clsx('h-full w-full object-cover', className)} />
  }
  const rot = Math.round(r * 50 - 25)
  const circleX = 20 + r2 * 60
  return (
    <div aria-hidden className={clsx('relative h-full w-full overflow-hidden', className)} style={{ background: meta.bg, color: meta.fg }}>
      <div className="absolute rounded-full opacity-90"
        style={{ background: meta.accent, width: '62%', aspectRatio: '1', left: `${circleX - 31}%`, top: r > 0.5 ? '-30%' : '48%' }} />
      <div className="absolute rounded-full mix-blend-multiply"
        style={{ background: meta.fg === '#FFFEFA' ? '#00000033' : '#19191914', width: '48%', aspectRatio: '1', left: `${circleX - 4}%`, top: r > 0.5 ? '-10%' : '30%' }} />
      <Icon strokeWidth={1.25}
        className="absolute"
        style={{
          width: size === 'lg' ? '58%' : '70%', height: 'auto', aspectRatio: '1',
          right: `${-8 + r2 * 10}%`, bottom: `${-18 + r * 12}%`, transform: `rotate(${rot}deg)`,
        }} />
    </div>
  )
}
