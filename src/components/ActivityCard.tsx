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
      case 'buddies': return { icon: Heart, text: tx(s.count === 1 ? '1 buddy going' : `${s.count} buddies going`, `บัดดี้ไปด้วย ${s.count} คน`), tone: 'violet' as const }
      case 'interest': return { icon: Sparkles, text: tx('Matches your interests', 'ตรงกับความสนใจของคุณ'), tone: 'lime' as const }
      case 'language': return { icon: Languages, text: tx(`Speaks ${s.codes.map((c) => languageName(c, lang)).join(', ')}`, `ใช้ภาษา${s.codes.map((c) => languageName(c, lang)).join(', ')}`), tone: 'sky' as const }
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

export function ActivityCard({ a, signals = [], featured = false }: {
  a: ActivityWithOrganizer; signals?: Signal[]; featured?: boolean
}) {
  const { t, lang } = useI18n()
  const stamp = dayStamp(a.starts_at, lang)
  const left = spotsLeft(a)
  const verified = a.organizer?.organizers?.verified
  return (
    <motion.article layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className={clsx('group relative flex flex-col overflow-hidden rounded-card border-[1.5px] border-ink bg-paper transition-shadow hover:shadow-lift',
        featured && 'md:col-span-2 md:flex-row')}>
      <div className={clsx('relative overflow-hidden', featured ? 'aspect-[16/10] md:aspect-auto md:w-[55%]' : 'aspect-[16/9]')}>
        <Cover id={a.id} category={a.category} coverPath={a.cover_path} size={featured ? 'lg' : 'md'}
          className="transition-transform duration-500 ease-out group-hover:scale-[1.03]" />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <Badge className="bg-paper/95 text-ink">{(() => { const I = categoryMeta(a.category).icon; return <I className="size-3" aria-hidden /> })()}{t(`cat.${a.category}` as never)}</Badge>
          {a.is_demo && <Badge className="bg-paper/95 text-ink-2">{t('act.demo')}</Badge>}
        </div>
      </div>

      <div className={clsx('flex flex-1', featured ? 'md:w-[45%]' : '')}>
        {/* Date stub, separated by a perforation like a ticket */}
        <div className="flex w-[74px] shrink-0 flex-col items-center justify-center border-r-[1.5px] border-dashed border-line py-4">
          <span className="text-[12px] font-semibold text-ink-3 uppercase">{stamp.weekday}</span>
          <span className="font-display text-[34px] leading-none font-extrabold tabular">{stamp.day}</span>
          <span className="text-[13px] font-medium text-ink-2">{stamp.month}</span>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2.5 p-4">
          <h3 className={clsx('leading-tight font-bold', featured ? 'text-2xl md:text-[28px]' : 'text-[19px]')}>
            <Link to={`/app/activity/${a.id}`} className="after:absolute after:inset-0 focus-visible:outline-none">
              {a.title}
            </Link>
          </h3>
          <div className="flex flex-col gap-1 text-sm text-ink-2">
            <span className="flex items-center gap-1.5"><Clock className="size-3.5 shrink-0" aria-hidden />{timeRange(a.starts_at, a.ends_at, lang)}</span>
            <span className="flex items-start gap-1.5"><MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden /><span className="line-clamp-1">{a.location}</span></span>
          </div>
          <SignalList signals={signals} max={featured ? 4 : 2} />
          <div className="mt-auto flex items-center justify-between gap-2 pt-1 text-[13px]">
            <span className="flex min-w-0 items-center gap-1 text-ink-2">
              <span className="truncate">{a.club?.name ?? a.organizer?.display_name}</span>
              {verified && <BadgeCheck className="size-4 shrink-0 text-violet" aria-label={t('act.verified')} />}
            </span>
            <span className={clsx('shrink-0 font-semibold tabular', left === 0 ? 'text-danger' : left <= 3 ? 'text-ink' : 'text-ink-2')}>
              {left === 0 ? t('act.full') : t('act.spotsLeft', { n: left })}
            </span>
          </div>
        </div>
      </div>
    </motion.article>
  )
}
