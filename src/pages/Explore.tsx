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
import { rovingKeyDown } from '../lib/a11y'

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
      .slice(0, 3)
      .map((x) => x.a)
  }, [data, prefs, session?.user.id])

  const filtering = cats.length > 0 || when !== 'all' || query.trim() !== ''
  // Next few things starting within 48 hours: a quick, time-led list.
  const soon = useMemo(() => (data?.activities ?? [])
    .filter((a) => new Date(a.starts_at).getTime() - Date.now() < 48 * 3600e3 && a.id !== picks[0]?.id && a.id !== picks[1]?.id)
    .slice(0, 4), [data, picks])
  // Without filters the editorial block above already shows these; don't repeat them in the grid.
  const shown = useMemo(() => new Set(filtering ? [] : [picks[0]?.id, picks[1]?.id, ...soon.map((a) => a.id)]), [filtering, picks, soon])
  const rest = useMemo(() => filtered.filter((a) => !shown.has(a.id)), [filtered, shown])
  const firstName = profile?.display_name.replace(/\s*\(.*\)$/, '').split(' ')[0]
  const toggleCat = (c: Category) => setCats((x) => (x.includes(c) ? x.filter((y) => y !== c) : [...x, c]))

  return (
    <div>
      <header className="mb-6 md:mb-8">
        <div>
          <h1 className="text-[clamp(2.25rem,7vw,5.25rem)] leading-[0.9] font-extrabold">
            {firstName ? <>{tx(`Hey ${firstName},`, `สวัสดี ${firstName}`)}<br /></> : null}{tx('what are you up for?', 'วันนี้อยากทำอะไรดี?')}
          </h1>
          <p className="mt-4 max-w-xl text-[17px] text-ink-2">
            {tx('Activities around KBU, from people who want company. Ask to join, and the organizer lets you in.', 'กิจกรรมรอบ ม.เกษมบัณฑิต จากคนที่อยากมีเพื่อนร่วมทาง ขอเข้าร่วม แล้วผู้จัดจะอนุมัติให้คุณ')}
          </p>
        </div>
      </header>

      {/* Search and filters come first, so typing never moves them. */}
      <section aria-label={tx('Filter activities', 'ตัวกรองกิจกรรม')} className="-mx-4 mb-8 px-4 py-3 md:sticky md:top-16 md:z-20 md:-mx-8 md:bg-ivory/92 md:px-8 md:backdrop-blur-md">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative sm:w-72 sm:shrink-0">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-3" aria-hidden />
            <label htmlFor="q" className="sr-only">{tx('Search activities', 'ค้นหากิจกรรม')}</label>
            <input id="q" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={tx('Search badminton, Thai, board games…', 'ค้นหา แบดมินตัน ภาษาไทย บอร์ดเกม…')}
              className="min-h-11 w-full rounded-full border-[1.5px] border-line bg-paper pr-10 pl-10 text-[15px] placeholder:text-ink-3 hover:border-ink-3 focus:border-brand focus:outline-none" />
            {query && <button type="button" onClick={() => setQuery('')} aria-label={tx('Clear search', 'ล้างคำค้นหา')} className="absolute top-1/2 right-2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-ink-3 hover:bg-sand"><X className="size-4" /></button>}
          </div>
          <div role="radiogroup" aria-label={tx('When', 'เมื่อไร')} onKeyDown={rovingKeyDown} className="flex w-full shrink-0 rounded-full border-[1.5px] border-line bg-paper p-1 sm:w-auto">
            {(['all', 'today', 'tomorrow', 'week'] as When[]).map((w) => (
              <button key={w} type="button" role="radio" aria-checked={when === w} tabIndex={when === w ? 0 : -1} onClick={() => setWhen(w)}
                className="relative min-h-9 flex-1 rounded-full px-2 text-[13px] font-semibold whitespace-nowrap min-[400px]:px-3.5 min-[400px]:text-sm">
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

      {data && !filtering && picks[0] && (
        <section aria-labelledby="picks" className="mb-12">
          <div className="mb-4 flex items-baseline justify-between gap-4">
            <h2 id="picks" className="text-[28px] leading-none font-extrabold md:text-[34px]">{tx('Picked for you', 'เลือกมาเพื่อคุณ')}</h2>
            <Link to="/app/profile#preferences" className="flex items-center gap-1.5 text-sm font-semibold text-brand-deep hover:underline">
              <SlidersHorizontal className="size-4" aria-hidden />{tx('Tune preferences', 'ปรับความชอบ')}
            </Link>
          </div>
          <ActivityCard a={picks[0]} variant="feature" signals={signalsFor(picks[0], prefs, data.goingMap.get(picks[0].id) ?? 0)} />
          {(soon.length > 0 || picks.length > 1) && (
            <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-14">
              {soon.length > 0 && (
                <div>
                  <h3 className="text-[22px] font-extrabold">{tx('Happening soon', 'เร็วๆ นี้')}</h3>
                  <ul className="mt-1 divide-y divide-line">
                    {soon.map((a) => <ActivityCard key={a.id} a={a} variant="row" />)}
                  </ul>
                </div>
              )}
              {picks.length > 1 && (
                <div>
                  <h3 className="mb-4 text-[22px] font-extrabold">{tx('Also for you', 'อาจถูกใจคุณ')}</h3>
                  <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-1">
                    {picks.slice(1, 2).map((a) => <ActivityCard key={a.id} a={a} signals={signalsFor(a, prefs, data.goingMap.get(a.id) ?? 0)} />)}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}


      {data && (filtering || rest.length > 0 || !picks[0]) && (
        <section aria-labelledby="all">
          <div className="mb-4 flex items-baseline justify-between gap-4">
            <h2 id="all" className="text-[28px] leading-none font-extrabold md:text-[34px]">{filtering ? tx('Matching activities', 'กิจกรรมที่ตรงกัน') : picks[0] ? tx('More at KBU', 'กิจกรรมอื่นที่ ม.เกษมบัณฑิต') : tx('Coming up at KBU', 'เร็วๆ นี้ที่ ม.เกษมบัณฑิต')}</h2>
            <p className="text-sm text-ink-3 tabular" aria-live="polite">{tx(`${filtered.length} ${filtered.length === 1 ? 'activity' : 'activities'}`, `${filtered.length} กิจกรรม`)}</p>
          </div>
          {filtered.length === 0 ? (
            <Empty title={filtering ? tx('Nothing matches yet', 'ยังไม่มีกิจกรรมที่ตรงกัน') : tx('No activities yet', 'ยังไม่มีกิจกรรม')}
              body={filtering ? tx('Try another day or fewer categories — or start the thing you were looking for.', 'ลองเปลี่ยนวันหรือลดหมวดหมู่ — หรือสร้างกิจกรรมที่คุณตามหาเองเลย') : tx('Be the first to put something on the calendar.', 'มาเป็นคนแรกที่สร้างกิจกรรมกัน')}
              action={<Link to="/app/create" className="mt-1 inline-flex min-h-11 items-center rounded-full bg-ink px-5 font-semibold text-paper hover:bg-brand hover:text-ink">{tx('Create an activity', 'สร้างกิจกรรม')}</Link>} />
          ) : (
            <motion.div layout className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              <AnimatePresence mode="popLayout">
                {rest.map((a) => (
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
