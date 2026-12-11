import { Link } from 'react-router'
import { motion } from 'motion/react'
import { clsx } from 'clsx'
import { BadgeCheck, Clock, MapPin, Sparkles, Users, Languages, Sprout, CalendarHeart, Heart } from 'lucide-react'
import { Cover } from './Cover'
import { Badge } from './ui'
import { categoryMeta, spotsLeft, type ActivityWithOrganizer } from '../lib/domain'
import { dayStamp, timeRange } from '../lib/format'
import { languageName, useI18n } from '../lib/i18n'
import type { Signal } from '../lib/recommend'

export function SignalList({ signals, max = 3 }: { signals: Signal[]; max?: number }) {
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
        return <li key={s.kind}><Badge tone={l.tone}><l.icon className="size-3" aria-hidden />{l.text}</Badge></li>
      })}
    </ul>
  )
}

/** Places bar: how full the activity is (real data, not decoration). */
export function PlacesBar({ capacity, taken, className }: { capacity: number; taken: number; className?: string }) {
  const pct = Math.min(100, Math.round((taken / Math.max(capacity, 1)) * 100))
  return (
    <span aria-hidden className={clsx('block h-1 overflow-hidden rounded-full bg-sand', className)}>
      <span className={clsx('block h-full rounded-full', pct >= 100 ? 'bg-danger' : 'bg-brand')} style={{ width: `${Math.max(pct, 4)}%` }} />
    </span>
  )
}

export function ActivityCard({ a, signals = [], featured = false }: {
  a: ActivityWithOrganizer; signals?: Signal[]; featured?: boolean
}) {
  const { t, lang } = useI18n()
  const stamp = dayStamp(a.starts_at, lang)
  const left = spotsLeft(a)
  const verified = a.organizer?.organizers?.verified
  const Icon = categoryMeta(a.category).icon
  return (
    <motion.article layout initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className={clsx('group relative flex flex-col rounded-card bg-paper ring-1 ring-line transition-[box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:shadow-lift',
        featured && 'md:col-span-2 md:flex-row')}>
      <div className={clsx('relative', featured ? 'aspect-[16/10] md:aspect-auto md:w-[58%]' : 'aspect-[16/10]')}>
        <div className={clsx('absolute inset-0 overflow-hidden rounded-t-card', featured && 'md:rounded-l-card md:rounded-tr-none')}>
          <Cover id={a.id} category={a.category} coverPath={a.cover_path} size={featured ? 'lg' : 'md'}
            className="transition-transform duration-700 ease-out group-hover:scale-[1.04]" />
        </div>
        <div className="absolute top-3 right-3 flex flex-wrap justify-end gap-1.5">
          <Badge className="bg-paper text-ink shadow-sm"><Icon className="size-3" aria-hidden />{t(`cat.${a.category}` as never)}</Badge>
          {a.is_demo && <Badge className="bg-paper/90 text-ink-3">{t('act.demo')}</Badge>}
        </div>
        {/* Date tab: a ticket stub pinned to the poster */}
        <div className={clsx('absolute left-4 flex min-w-[64px] flex-col items-center rounded-[4px] bg-paper px-3 pt-1.5 pb-2 shadow-lift ring-1 ring-line',
          featured ? '-bottom-7 md:top-4 md:bottom-auto' : '-bottom-7')}>
          <span className="text-[12px] font-bold text-brand-deep">{stamp.weekday}</span>
          <span className="font-poster text-[34px] leading-[0.9] font-extrabold tabular">{stamp.day}</span>
          <span className="text-[12px] font-semibold text-ink-2">{stamp.month}</span>
        </div>
      </div>

      <div className={clsx('flex min-w-0 flex-1 flex-col gap-3 px-5 pb-5', featured ? 'pt-10 md:w-[42%] md:pt-6' : 'pt-10')}>
        <h3 className={clsx('font-poster leading-[1.02] font-extrabold', featured ? 'text-[30px] md:text-[38px]' : 'text-[24px]')}>
          <Link to={`/app/activity/${a.id}`} className="after:absolute after:inset-0 after:rounded-card focus-visible:outline-none">{a.title}</Link>
        </h3>
        <div className="flex flex-col gap-1 text-[14px] text-ink-2">
          <span className="flex items-center gap-1.5"><Clock className="size-3.5 shrink-0 text-brand" aria-hidden />{timeRange(a.starts_at, a.ends_at, lang)}</span>
          <span className="flex items-start gap-1.5"><MapPin className="mt-0.5 size-3.5 shrink-0 text-brand" aria-hidden /><span className="line-clamp-1">{a.location}</span></span>
        </div>
        <SignalList signals={signals} max={featured ? 4 : 2} />
        <div className="mt-auto flex flex-col gap-2 pt-1">
          <div className="flex items-center justify-between gap-2 text-[13px]">
            <span className="flex min-w-0 items-center gap-1 text-ink-2">
              <span className="truncate">{a.club?.name ?? a.organizer?.display_name}</span>
              {verified && <BadgeCheck className="size-4 shrink-0 text-brand" aria-label={t('act.verified')} />}
            </span>
            <span className={clsx('shrink-0 font-semibold tabular', left === 0 ? 'text-danger' : 'text-ink')}>
              {left === 0 ? t('act.full') : t('act.spotsLeft', { n: left })}
            </span>
          </div>
          <PlacesBar capacity={a.capacity} taken={a.approved_count} />
        </div>
      </div>
    </motion.article>
  )
}
