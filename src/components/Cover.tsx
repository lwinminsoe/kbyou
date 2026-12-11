import { clsx } from 'clsx'
import { categoryMeta, type Category, type CoverPattern } from '../lib/domain'
import { publicFileUrl } from '../lib/supabase'

/** Deterministic number from a string, so each activity keeps its own composition. */
function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return (h >>> 0) / 4294967295
}

function Pattern({ kind, color, id }: { kind: CoverPattern; color: string; id: string }) {
  const common = { id, patternUnits: 'userSpaceOnUse' as const }
  switch (kind) {
    case 'grid': return <pattern {...common} width="20" height="20"><rect width="9" height="9" fill={color} /></pattern>
    case 'waves': return <pattern {...common} width="40" height="18"><path d="M0 9 Q10 0 20 9 T40 9" fill="none" stroke={color} strokeWidth="2.2" /></pattern>
    case 'dots': return <pattern {...common} width="18" height="18"><circle cx="9" cy="9" r="2.6" fill={color} /></pattern>
    case 'stripes': return <pattern {...common} width="16" height="16" patternTransform="rotate(-35)"><rect width="6" height="16" fill={color} /></pattern>
    case 'ruled': return <pattern {...common} width="400" height="22"><line x1="0" y1="21" x2="400" y2="21" stroke={color} strokeWidth="1.4" /></pattern>
    case 'halves': return <pattern {...common} width="28" height="28"><path d="M14 4 A10 10 0 0 0 14 24 Z" fill={color} /></pattern>
    case 'arcs': return <pattern {...common} width="44" height="44"><path d="M0 44 A44 44 0 0 1 44 0" fill="none" stroke={color} strokeWidth="2.2" /></pattern>
    default: return null
  }
}

/**
 * Original generative poster art (no stock imagery): a rising half-sun over a horizon line,
 * a category pattern and the category icon, composed from a seed of the activity id.
 * An uploaded cover photo replaces it when present.
 */
export function Cover({ id, category, coverPath, className, size = 'md' }: {
  id: string; category: Category; coverPath?: string | null; className?: string; size?: 'sm' | 'md' | 'lg'
}) {
  const url = publicFileUrl('covers', coverPath)
  const meta = categoryMeta(category)
  const Icon = meta.icon
  const r = hash(id), r2 = hash(id + 'b'), r3 = hash(id + 'c')
  if (url) return <img src={url} alt="" loading="lazy" className={clsx('h-full w-full object-cover', className)} />

  const pid = `p-${id.replace(/[^a-z0-9]/gi, '').slice(0, 12)}-${category}`
  const cx = 230 + r * 120          // sun centre
  const horizon = 168 + r2 * 34     // horizon line
  const rad = 92 + r3 * 34
  const rays = meta.pattern === 'rays'
  return (
    <div aria-hidden className={clsx('relative h-full w-full overflow-hidden', className)} style={{ background: meta.bg }}>
      <svg viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
        <defs>
          {!rays && <Pattern kind={meta.pattern} color={meta.fg} id={pid} />}
          <clipPath id={`${pid}-sky`}><rect width="400" height={horizon} /></clipPath>
        </defs>
        {!rays && <rect width="400" height="250" fill={`url(#${pid})`} opacity="0.13" />}
        {rays && Array.from({ length: 14 }, (_, i) => {
          const a = (Math.PI * (i + 0.5)) / 14
          return <line key={i} x1={cx} y1={horizon} x2={cx - Math.cos(a) * 420} y2={horizon - Math.sin(a) * 420} stroke={meta.fg} strokeOpacity="0.14" strokeWidth="9" />
        })}
        {/* the half-sun: left half solid, right half outlined, rising behind the horizon */}
        <g clipPath={`url(#${pid}-sky)`}>
          <path d={`M${cx} ${horizon - rad} A${rad} ${rad} 0 0 0 ${cx} ${horizon + rad} Z`} fill={meta.sun} />
          <path d={`M${cx + 6} ${horizon - rad} A${rad} ${rad} 0 0 1 ${cx + 6} ${horizon + rad} Z`} fill="none" stroke={meta.sun} strokeWidth="3" />
        </g>
        <line x1="0" y1={horizon} x2="400" y2={horizon} stroke={meta.fg} strokeWidth="2.5" />
      </svg>
      <Icon strokeWidth={1.5} className="absolute" style={{
        color: meta.fg,
        width: size === 'lg' ? '22%' : size === 'sm' ? '30%' : '26%', height: 'auto', aspectRatio: '1',
        left: `${7 + r2 * 6}%`, top: `${12 + r3 * 8}%`, transform: `rotate(${Math.round(r * 24 - 12)}deg)`,
      }} />
    </div>
  )
}
