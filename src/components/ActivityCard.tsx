import { Link } from 'react-router'
import { motion } from 'motion/react'
import { clsx } from 'clsx'
import { ArrowRight, BadgeCheck, Sparkles, Users, Languages, Sprout, CalendarHeart, Heart } from 'lucide-react'
import { Cover } from './Cover'
import { Badge } from './ui'
import { spotsLeft, type ActivityWithOrganizer } from '../lib/domain'
import { dayStamp, longDate, timeRange } from '../lib/format'
import { languageName, useI18n } from '../lib/i18n'
import type { Signal } from '../lib/recommend'

export function SignalList({ signals, max = 3, onPhoto = false }: { signals: Signal[]; max?: number; onPhoto?: boolean }) {
  const { t, tx, lang } = useI18n()
  if (!signals.length) return null
  const label = (s: Signal) => {
    switch (s.kind) {
      case 'buddies': return { icon: Heart, text: tx(s.count === 1 ? '1 buddy going' : `${s.count} buddies going`, `บัดดี้ไปด้วย ${s.count} คน`), tone: 'solid' as const }
      case 'interest': return { icon: Sparkles, text: tx('Matches your interests', 'ตรงกับความสนใจของคุณ'), tone: 'brand' as const }
      case 'language': return { icon: Languages, text: tx(`Speaks ${s.codes.map((c) => languageName(c, lang)).join(', ')}`, `ใช้ภาษา${s.codes.map((c) => languageName(c, lang)).join(', ')}`), tone: 'soft' as const }
      case 'beginner': return { icon: Sprout, text: t('act.beginner'), tone: 'neutral' as const }
      case 'size': return { icon: Users, text: tx('Your group size', 'ขนาดกลุ่มที่คุณชอบ'), tone: 'neutral' as const }
      case 'time': return { icon: CalendarHeart, text: tx('When you are free', 'ตรงกับเวลาว่างของคุณ'), tone: 'neutral' as const }
    }
  }
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label={tx('Why this fits you', 'ทำไมถึงเหมาะกับคุณ')}>
      {signals.slice(0, max).map((s) => {
        const l = label(s)
        return <li key={s.kind}><Badge tone={onPhoto ? 'neutral' : l.tone} className={onPhoto ? 'bg-paper/95 text-ink' : undefined}><l.icon className="size-3" aria-hidden />{l.text}</Badge></li>
      })}
    </ul>
  )
}

/** Places bar: how full the activity is (real data, not decoration). */
export function PlacesBar({ capacity, taken, className }: { capacity: number; taken: number; className?: string }) {
  const pct = Math.min(100, Math.round((taken / Math.max(capacity, 1)) * 100))
  return (
    <span aria-hidden className={clsx('block h-1 overflow-hidden rounded-full bg-line/70', className)}>
      <span className={clsx('block h-full rounded-full', pct >= 100 ? 'bg-danger' : 'bg-brand')} style={{ width: `${Math.max(pct, 4)}%` }} />
    </span>
  )
}

function Places({ a }: { a: ActivityWithOrganizer }) {
  const { t } = useI18n()
  const left = spotsLeft(a)
  return <span className={clsx('font-semibold tabular', left === 0 ? 'text-danger' : left <= 3 ? 'text-brand-deep' : 'text-ink-2')}>{left === 0 ? t('act.full') : t('act.spotsLeft', { n: left })}</span>
}

function Organizer({ a, className }: { a: ActivityWithOrganizer; className?: string }) {
  const { t } = useI18n()
  return (
    <span className={clsx('flex min-w-0 items-center gap-1', className)}>
      <span className="truncate">{a.club?.name ?? a.organizer?.display_name}</span>
      {a.organizer?.organizers?.verified && <BadgeCheck className="size-4 shrink-0 text-brand" aria-label={t('act.verified')} />}
    </span>
  )
}

const enter = { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, scale: 0.98 }, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] as const } }

/**
 * feature — the one immersive recommendation (photo-led, text on a scrim).
 * grid    — magazine-style card: photo, then text on the page (no box).
 * row     — compact, time-led list item for "happening soon".
 */
export function ActivityCard({ a, signals = [], variant = 'grid' }: { a: ActivityWithOrganizer; signals?: Signal[]; variant?: 'feature' | 'grid' | 'row' }) {
  const { t, tx, lang } = useI18n()
  const stamp = dayStamp(a.starts_at, lang)
  const href = `/app/activity/${a.id}`
  const cat = t(`cat.${a.category}` as never)

  if (variant === 'feature') {
    return (
      <motion.article layout {...enter} className="group relative isolate overflow-hidden rounded-[20px] bg-ink text-paper">
        <div className="aspect-[3/4] sm:aspect-[16/9] lg:aspect-[21/9]">
          <Cover id={a.id} category={a.category} title={a.title} coverPath={a.cover_path} ratio={21 / 9} sizes="100vw" eager
            className="transition-transform duration-[1.2s] ease-out group-hover:scale-[1.03]" />
        </div>
        {/* scrim: keeps text at ≥4.5:1 over any photo */}
        <div aria-hidden className="absolute inset-0 bg-[linear-gradient(to_top,rgb(24_24_24/0.94)_0%,rgb(24_24_24/0.78)_45%,rgb(24_24_24/0.25)_80%,rgb(24_24_24/0)_100%)]" />
        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-3 p-5 sm:gap-4 sm:p-9 lg:max-w-[62%] lg:p-12">
          <p className="text-[14px] font-semibold text-peach"><span className="hidden sm:inline">{cat} · </span>{longDate(a.starts_at, lang)} · {timeRange(a.starts_at, a.ends_at, lang)}</p>
          <h3 className="font-poster text-[clamp(2.4rem,5.5vw,4.6rem)] leading-[0.9] font-extrabold">
            <Link to={href} className="rounded-sm hover:text-peach focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-paper">{a.title}</Link>
          </h3>
          <div className="hidden sm:block"><SignalList signals={signals} max={3} onPhoto /></div>
          <div className="sm:hidden"><SignalList signals={signals} max={1} onPhoto /></div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[15px] text-paper/85">
            <Organizer a={a} />
            <span className="hidden sm:inline">{a.location}</span>
          </div>
          <Link to={href} aria-label={tx(`See activity: ${a.title}`, `ดูกิจกรรม: ${a.title}`)}
            className="group/cta mt-1 inline-flex min-h-11 w-fit items-center gap-2 rounded-full bg-brand px-5 font-semibold text-ink transition-colors hover:bg-brand-light focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-paper active:scale-[0.97]">
            {tx('See activity', 'ดูกิจกรรม')} <ArrowRight className="size-4 transition-transform group-hover/cta:translate-x-1" aria-hidden />
          </Link>
        </div>
      </motion.article>
    )
  }

  if (variant === 'row') {
    return (
      <motion.li layout {...enter} className="group relative flex items-center gap-4 py-4">
        <div className="w-14 shrink-0 text-center">
          <p className="font-poster text-[26px] leading-none font-extrabold tabular">{new Date(a.starts_at).toLocaleTimeString(lang === 'th' ? 'th-TH' : 'en-GB', { hour: '2-digit', minute: '2-digit', hour12: false })}</p>
          <p className="mt-1 text-[12px] font-semibold text-brand-deep">{stamp.weekday} {stamp.day}</p>
        </div>
        <div className="size-16 shrink-0 overflow-hidden rounded-xl sm:size-20">
          <Cover id={a.id} category={a.category} title={a.title} coverPath={a.cover_path} ratio={1} sizes="80px" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-poster text-[21px] leading-tight font-extrabold">
            <Link to={href} className="block truncate after:absolute after:inset-0 rounded-sm focus-visible:outline-2 focus-visible:outline-brand-deep group-hover:text-brand-deep">{a.title}</Link>
          </h3>
          <p className="truncate text-[14px] text-ink-2">{a.location}</p>
        </div>
        <div className="hidden shrink-0 text-right text-[13px] sm:block"><Places a={a} /></div>
      </motion.li>
    )
  }

  return (
    <motion.article layout {...enter} className="group relative flex flex-col gap-3.5">
      <div className="relative aspect-[4/3] overflow-hidden rounded-[16px]">
        <Cover id={a.id} category={a.category} title={a.title} coverPath={a.cover_path} ratio={4 / 3}
          className="transition-transform duration-700 ease-out group-hover:scale-[1.04]" />
        <span className="absolute top-3 left-3 rounded-full bg-paper px-3 py-1 text-[13px] font-bold text-ink shadow-sm">
          {stamp.weekday} {stamp.day} {stamp.month}
        </span>
        {a.is_demo && <span className="absolute top-3 right-3 rounded-full bg-ink/70 px-2.5 py-1 text-[11.5px] font-semibold text-paper">{t('act.demo')}</span>}
      </div>
      <div className="flex flex-col gap-1.5 px-0.5">
        <p className="text-[13px] font-semibold text-brand-deep">{cat} · {timeRange(a.starts_at, a.ends_at, lang)}</p>
        <h3 className="font-poster text-[25px] leading-[1.02] font-extrabold">
          <Link to={href} className="after:absolute after:inset-0 after:rounded-[16px] rounded-sm focus-visible:outline-2 focus-visible:outline-brand-deep group-hover:text-brand-deep">{a.title}</Link>
        </h3>
        <p className="truncate text-[14px] text-ink-2">{a.location}</p>
        {signals.length > 0 && <div className="mt-1"><SignalList signals={signals} max={2} /></div>}
        <div className="mt-2 flex items-center justify-between gap-3 text-[13px] text-ink-2">
          <Organizer a={a} />
          <Places a={a} />
        </div>
        <PlacesBar capacity={a.capacity} taken={a.approved_count} />
      </div>
    </motion.article>
  )
}
