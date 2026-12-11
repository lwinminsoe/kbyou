import { useState } from 'react'
import { Link } from 'react-router'
import { motion } from 'motion/react'
import { ActivityCard } from '../components/ActivityCard'
import { Badge, Empty, ErrorNote, PageHeader, Spinner } from '../components/ui'
import { useAuth } from '../lib/auth'
import { ACTIVITY_SELECT, isPast, type ActivityWithOrganizer } from '../lib/domain'
import { dayStamp } from '../lib/format'
import { must, useAsync } from '../lib/hooks'
import { useI18n } from '../lib/i18n'
import { rovingKeyDown } from '../lib/a11y'
import { supabase } from '../lib/supabase'

type Tab = 'going' | 'pending' | 'organizing' | 'past'

export default function MyPlans() {
  const { session } = useAuth()
  const me = session!.user.id
  const { t, tx, lang } = useI18n()
  const [tab, setTab] = useState<Tab>('going')

  const { data, error, loading, reload } = useAsync(async () => {
    const [reqs, organized] = await Promise.all([
      supabase.from('activity_join_requests').select(`status, activity:activities(${ACTIVITY_SELECT})`).eq('user_id', me).in('status', ['pending', 'approved', 'rejected']),
      supabase.from('activities').select(ACTIVITY_SELECT).eq('organizer_id', me).order('starts_at'),
    ])
    const r = (must(reqs) as unknown as { status: string; activity: ActivityWithOrganizer | null }[]).filter((x) => x.activity)
    const orgs = must(organized) as unknown as ActivityWithOrganizer[]
    // Pending request counts for activities I organize (RLS lets organizers read them).
    const ids = orgs.map((a) => a.id)
    const pendingCounts = new Map<string, number>()
    if (ids.length) {
      const pend = must(await supabase.from('activity_join_requests').select('activity_id').in('activity_id', ids).eq('status', 'pending'))
      for (const p of pend) pendingCounts.set(p.activity_id, (pendingCounts.get(p.activity_id) ?? 0) + 1)
    }
    return { r, orgs, pendingCounts }
  }, [me])

  const lists = data && {
    going: data.r.filter((x) => x.status === 'approved' && !isPast(x.activity!) && x.activity!.status !== 'cancelled').map((x) => x.activity!),
    pending: data.r.filter((x) => x.status === 'pending' && !isPast(x.activity!)).map((x) => x.activity!),
    organizing: data.orgs.filter((a) => !isPast(a) && a.status !== 'cancelled'),
    past: [
      ...data.r.filter((x) => isPast(x.activity!) || x.activity!.status === 'cancelled' || x.status === 'rejected').map((x) => ({ a: x.activity!, note: x.status === 'rejected' ? t('act.rejected') : undefined })),
      ...data.orgs.filter((a) => isPast(a) || a.status === 'cancelled').map((a) => ({ a, note: tx('You organized', 'คุณเป็นผู้จัด') })),
    ].sort((x, y) => +new Date(y.a.starts_at) - +new Date(x.a.starts_at)),
  }

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: 'going', label: tx('Going', 'ไปแน่นอน'), count: lists?.going.length },
    { id: 'pending', label: tx('Waiting for approval', 'รออนุมัติ'), count: lists?.pending.length },
    { id: 'organizing', label: tx('Organizing', 'ที่ฉันจัด'), count: lists?.organizing.length },
    { id: 'past', label: tx('Past & cancelled', 'ผ่านไปแล้ว/ยกเลิก'), count: lists?.past.length },
  ]

  return (
    <div>
      <PageHeader title={t('nav.plans')} sub={tx("Everything you're going to, waiting on, or hosting.", 'ทุกกิจกรรมที่คุณจะไป กำลังรอ หรือเป็นผู้จัด')} />
      <div role="tablist" aria-label={t('nav.plans')} onKeyDown={rovingKeyDown} className="-mx-4 mb-8 flex gap-1 overflow-x-auto border-b border-line px-4 md:mx-0 md:px-0">
        {tabs.map((x) => (
          <button key={x.id} role="tab" id={`tab-${x.id}`} aria-selected={tab === x.id} tabIndex={tab === x.id ? 0 : -1} aria-controls="plans-panel" onClick={() => setTab(x.id)}
            className={`relative min-h-12 shrink-0 px-3 text-[15px] font-semibold whitespace-nowrap sm:px-4 ${tab === x.id ? 'text-ink' : 'text-ink-3 hover:text-ink'}`}>
            {x.label}{x.count != null && <span className="ml-1.5 tabular text-ink-3">{x.count}</span>}
            {tab === x.id && <motion.span layoutId="plans-tab" className="absolute inset-x-2 -bottom-px h-[3px] rounded-full bg-brand" />}
          </button>
        ))}
      </div>
      <div id="plans-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {loading && !data && <Spinner />}
        {error && <ErrorNote message={error} onRetry={reload} />}
        {lists && tab !== 'past' && (lists[tab].length === 0 ? (
          <Empty
            title={tab === 'going' ? tx('Nothing booked yet', 'ยังไม่มีกิจกรรมที่จะไป') : tab === 'pending' ? tx('No requests waiting', 'ไม่มีคำขอที่รออยู่') : tx('You are not hosting anything', 'คุณยังไม่ได้จัดกิจกรรม')}
            body={tab === 'organizing' ? tx('Start something small — a study session, a lunch, a game night. People ask to join, you approve.', 'เริ่มจากเล็กๆ — ติวหนังสือ กินข้าวกลางวัน คืนบอร์ดเกม คนอื่นขอเข้าร่วม คุณเป็นคนอนุมัติ') : tx('Find an activity and ask to join. Once the organizer approves you, it moves to Going.', 'หากิจกรรมแล้วขอเข้าร่วม เมื่อผู้จัดอนุมัติ กิจกรรมจะย้ายมาที่ “ไปแน่นอน”')}
            action={<Link to={tab === 'organizing' ? '/app/create' : '/app'} className="inline-flex min-h-11 items-center rounded-full bg-ink px-5 font-semibold text-paper hover:bg-brand hover:text-ink">{tab === 'organizing' ? tx('Create an activity', 'สร้างกิจกรรม') : tx('Explore activities', 'สำรวจกิจกรรม')}</Link>} />
        ) : (
          <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {lists[tab].map((a) => (
              <div key={a.id} className="relative">
                <ActivityCard a={a} />
                {tab === 'organizing' && (data!.pendingCounts.get(a.id) ?? 0) > 0 && (
                  <Link to={`/app/activity/${a.id}`} className="absolute -top-2.5 right-3 z-10 rounded-full bg-brand px-3 py-1 text-[13px] font-bold text-paper shadow-lift hover:bg-brand hover:text-ink">
                    {tx(`${data!.pendingCounts.get(a.id)} to review`, `รอพิจารณา ${data!.pendingCounts.get(a.id)}`)}
                  </Link>
                )}
              </div>
            ))}
          </div>
        ))}
        {lists && tab === 'past' && (lists.past.length === 0 ? <Empty title={tx('Nothing here yet', 'ยังไม่มีอะไร')} body={tx('Finished and cancelled activities show up here.', 'กิจกรรมที่จบแล้วหรือถูกยกเลิกจะแสดงที่นี่')} /> : (
          <ul className="flex flex-col divide-y divide-line rounded-card border-[1.5px] border-line bg-paper">
            {lists.past.map(({ a, note }) => {
              const s = dayStamp(a.starts_at, lang)
              return (
                <li key={a.id + (note ?? '')}>
                  <Link to={`/app/activity/${a.id}`} className="flex items-center gap-4 px-4 py-3 hover:bg-sand">
                    <span className="w-14 text-center"><span className="block font-display text-xl font-bold tabular">{s.day}</span><span className="text-[12px] text-ink-3">{s.month}</span></span>
                    <span className="flex-1 font-medium">{a.title}</span>
                    {a.status === 'cancelled' ? <Badge tone="danger">{t('act.cancelled')}</Badge> : note ? <Badge>{note}</Badge> : <Badge>{t('act.past')}</Badge>}
                  </Link>
                </li>
              )
            })}
          </ul>
        ))}
      </div>
    </div>
  )
}
