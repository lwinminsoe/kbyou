import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { Search, X, SlidersHorizontal } from 'lucide-react'
import { ActivityCard } from '../components/ActivityCard'
import { Chip, Empty, ErrorNote, Spinner } from '../components/ui'
import { useAuth } from '../lib/auth'
import { CATEGORIES, ACTIVITY_SELECT, type ActivityWithOrganizer, type Category } from '../lib/domain'
import { whenWindow } from '../lib/format'
import { must, useAsync } from '../lib/hooks'
import { useI18n } from '../lib/i18n'
import { score, signalsFor } from '../lib/recommend'
import { supabase } from '../lib/supabase'

type When = 'all' | 'today' | 'tomorrow' | 'week'

export default function Explore() {
  const { profile, prefs, session } = useAuth()
  const { t, tx } = useI18n()
  const [query, setQuery] = useState('')
  const [when, setWhen] = useState<When>('all')
  const [cats, setCats] = useState<Category[]>([])

  const { data, error, loading, reload } = useAsync(async () => {
    const [acts, going] = await Promise.all([
      supabase.from('activities').select(ACTIVITY_SELECT)
        .eq('status', 'published').eq('is_hidden', false).gt('ends_at', new Date().toISOString())
        .order('starts_at').limit(200),
      supabase.rpc('my_buddies_going'),
    ])
    const goingMap = new Map((must(going) ?? []).map((g) => [g.activity_id, g.buddy_count]))
    return { activities: must(acts) as unknown as ActivityWithOrganizer[], goingMap }
  }, [session?.user.id])

  const filtered = useMemo(() => {
    if (!data) return []
    const win = whenWindow(when)
    const q = query.trim().toLowerCase()
    return data.activities.filter((a) => {
      if (cats.length && !cats.includes(a.category)) return false
      if (win) { const s = new Date(a.starts_at); if (s < win[0] && new Date(a.ends_at) < win[0]) return false; if (s >= win[1]) return false }
      if (q && !`${a.title} ${a.description} ${a.location} ${a.club?.name ?? ''}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [data, when, cats, query])

  const picks = useMemo(() => {
    if (!data || !prefs) return []
    return data.activities
      .filter((a) => a.organizer_id !== session?.user.id && a.approved_count < a.capacity)
      .map((a) => ({ a, s: score(a, prefs, data.goingMap.get(a.id) ?? 0) }))
      .filter((x) => x.s >= 4)
      .sort((x, y) => y.s - x.s)
      .slice(0, 2)
      .map((x) => x.a)
  }, [data, prefs, session?.user.id])

  const filtering = cats.length > 0 || when !== 'all' || query.trim() !== ''
  const firstName = profile?.display_name.replace(/\s*\(.*\)$/, '').split(' ')[0]
  const toggleCat = (c: Category) => setCats((x) => (x.includes(c) ? x.filter((y) => y !== c) : [...x, c]))

  return (
    <div>
      <header className="mb-8 grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
        <div>
          <h1 className="text-[clamp(2.25rem,6vw,4rem)] leading-[0.98] font-extrabold">
            {firstName ? <>{tx(`Hey ${firstName},`, `สวัสดี ${firstName}`)}<br /></> : null}{tx('what are you up for?', 'วันนี้อยากทำอะไรดี?')}
          </h1>
          <p className="mt-3 max-w-xl text-[17px] text-ink-2">
            {tx('Activities around KBU, from people who want company. Ask to join, and the organizer lets you in.', 'กิจกรรมรอบ ม.เกษมบัณฑิต จากคนที่อยากมีเพื่อนร่วมทาง ขอเข้าร่วม แล้วผู้จัดจะอนุมัติให้คุณ')}
          </p>
        </div>
      </header>

      {/* Filters */}
      <section aria-label={tx('Filter activities', 'ตัวกรองกิจกรรม')} className="-mx-4 mb-8 border-b md:sticky md:top-16 md:z-20 border-line bg-ivory/95 px-4 py-3 backdrop-blur-sm md:-mx-8 md:px-8">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative sm:w-72 sm:shrink-0">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-3" aria-hidden />
            <label htmlFor="q" className="sr-only">{tx('Search activities', 'ค้นหากิจกรรม')}</label>
            <input id="q" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={tx('Search badminton, Thai, board games…', 'ค้นหา แบดมินตัน ภาษาไทย บอร์ดเกม…')}
              className="min-h-11 w-full rounded-full border-[1.5px] border-line bg-paper pr-10 pl-10 text-[15px] placeholder:text-ink-3 hover:border-ink-3 focus:border-brand focus:outline-none" />
            {query && <button type="button" onClick={() => setQuery('')} aria-label={tx('Clear search', 'ล้างคำค้นหา')} className="absolute top-1/2 right-2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-ink-3 hover:bg-sand"><X className="size-4" /></button>}
          </div>
          <div role="radiogroup" aria-label={tx('When', 'เมื่อไร')} className="flex shrink-0 rounded-full border-[1.5px] border-line bg-paper p-1">
            {(['all', 'today', 'tomorrow', 'week'] as When[]).map((w) => (
              <button key={w} type="button" role="radio" aria-checked={when === w} onClick={() => setWhen(w)}
                className="relative min-h-9 flex-1 rounded-full px-3.5 text-sm font-semibold whitespace-nowrap">
                {when === w && <motion.span layoutId="when-pill" className="absolute inset-0 rounded-full bg-ink" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
                <span className={`relative ${when === w ? 'text-paper' : 'text-ink-2'}`}>{t(`when.${w}`)}</span>
              </button>
            ))}
          </div>
          </div>
          <div className="-mx-4 flex min-w-0 gap-2 overflow-x-auto px-4 pb-1 [mask-image:linear-gradient(to_right,black_88%,transparent)] [scrollbar-width:none] xl:mx-0 xl:px-0 xl:pb-0">
            {CATEGORIES.map((c) => (
              <Chip key={c.id} selected={cats.includes(c.id)} onClick={() => toggleCat(c.id)} className="shrink-0"
                icon={<c.icon className="size-4" aria-hidden />}>{t(`cat.${c.id}`)}</Chip>
            ))}
          </div>
        </div>
      </section>

      {loading && <Spinner label={t('common.loading')} />}
      {error && <ErrorNote message={error} onRetry={reload} />}

      {data && !filtering && picks.length > 0 && (
        <section aria-labelledby="picks" className="mb-14">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 id="picks" className="text-2xl font-bold md:text-3xl">{tx('Picked for you', 'เลือกมาเพื่อคุณ')}</h2>
            <Link to="/app/profile#preferences" className="flex items-center gap-1.5 text-sm font-semibold text-brand-deep hover:underline">
              <SlidersHorizontal className="size-4" aria-hidden />{tx('Tune preferences', 'ปรับความชอบ')}
            </Link>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {picks.map((a, i) => (
              <ActivityCard key={a.id} a={a} featured={i === 0} signals={signalsFor(a, prefs, data.goingMap.get(a.id) ?? 0)} />
            ))}
          </div>
        </section>
      )}

      {data && (
        <section aria-labelledby="all">
          <div className="mb-4 flex items-baseline justify-between gap-4">
            <h2 id="all" className="text-2xl font-bold md:text-3xl">{filtering ? tx('Matching activities', 'กิจกรรมที่ตรงกัน') : tx('Coming up at KBU', 'เร็วๆ นี้ที่ ม.เกษมบัณฑิต')}</h2>
            <p className="text-sm text-ink-3 tabular" aria-live="polite">{tx(`${filtered.length} ${filtered.length === 1 ? 'activity' : 'activities'}`, `${filtered.length} กิจกรรม`)}</p>
          </div>
          {filtered.length === 0 ? (
            <Empty title={filtering ? tx('Nothing matches yet', 'ยังไม่มีกิจกรรมที่ตรงกัน') : tx('No activities yet', 'ยังไม่มีกิจกรรม')}
              body={filtering ? tx('Try another day or fewer categories — or start the thing you were looking for.', 'ลองเปลี่ยนวันหรือลดหมวดหมู่ — หรือสร้างกิจกรรมที่คุณตามหาเองเลย') : tx('Be the first to put something on the calendar.', 'มาเป็นคนแรกที่สร้างกิจกรรมกัน')}
              action={<Link to="/app/create" className="mt-1 inline-flex min-h-11 items-center rounded-full bg-ink px-5 font-semibold text-paper hover:bg-brand hover:text-ink">{tx('Create an activity', 'สร้างกิจกรรม')}</Link>} />
          ) : (
            <motion.div layout className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <AnimatePresence mode="popLayout">
                {filtered.map((a) => (
                  <ActivityCard key={a.id} a={a} signals={signalsFor(a, prefs, data.goingMap.get(a.id) ?? 0)} />
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </section>
      )}
    </div>
  )
}
