import { useEffect } from 'react'
import { Link } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { clsx } from 'clsx'
import { Bell, CheckCheck, HeartHandshake, UserPlus, CircleCheck, CircleX, CalendarClock, Ban, BadgeCheck, Landmark, Send, UserMinus } from 'lucide-react'
import { Avatar, Button, Empty, ErrorNote, PageHeader, Spinner } from '../components/ui'
import { useAuth } from '../lib/auth'
import { must, useAsync } from '../lib/hooks'
import { relativeTime } from '../lib/format'
import { useI18n } from '../lib/i18n'
import { supabase } from '../lib/supabase'

const ICONS = {
  join_request_submitted: Send, join_request_received: UserPlus, join_request_approved: CircleCheck,
  join_request_rejected: CircleX, buddy_request_received: HeartHandshake, buddy_match: HeartHandshake,
  activity_updated: CalendarClock, activity_cancelled: Ban, participant_removed: UserMinus,
  organizer_verified: BadgeCheck, university_approval_changed: Landmark,
}

type Row = { id: string; type: keyof typeof ICONS; activity_id: string | null; data: Record<string, string>; read_at: string | null; created_at: string; actor: { display_name: string; avatar_path: string | null } | null }

export default function Notifications() {
  const { session } = useAuth()
  const me = session!.user.id
  const { t, tx, lang } = useI18n()
  const { data, error, loading, reload, setData } = useAsync(async () => must(await supabase.from('notifications')
    .select('*, actor:profiles!notifications_actor_id_fkey(display_name, avatar_path)').eq('user_id', me)
    .order('created_at', { ascending: false }).limit(60)) as unknown as Row[], [me])

  useEffect(() => {
    const ch = supabase.channel(`notif-page-${me}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${me}` }, () => reload(true))
      .subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [me, reload])

  async function markAll() {
    const { error } = await supabase.rpc('mark_notifications_read', {})
    if (!error) {
      setData((xs) => xs?.map((x) => ({ ...x, read_at: x.read_at ?? new Date().toISOString() })) ?? null)
      window.dispatchEvent(new Event('kbyou:notifications-read'))
    }
  }
  async function open(n: Row) {
    if (n.read_at) return
    await supabase.rpc('mark_notifications_read', { p_ids: [n.id] })
    window.dispatchEvent(new Event('kbyou:notifications-read'))
  }

  const unread = data?.filter((n) => !n.read_at).length ?? 0
  const href = (n: Row) => n.type.startsWith('buddy') ? '/app/buddies' : n.activity_id ? `/app/activity/${n.activity_id}` : '/app/profile'

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={t('nav.notifications')} action={unread > 0 ? <Button variant="secondary" size="sm" onClick={markAll}><CheckCheck className="size-4" />{tx('Mark all as read', 'อ่านทั้งหมดแล้ว')}</Button> : undefined} />
      {loading && !data && <Spinner />}
      {error && <ErrorNote message={error} onRetry={reload} />}
      {data && data.length === 0 && <Empty title={tx('All quiet', 'ยังเงียบอยู่')} body={tx('Join requests, approvals and new buddy connections will show up here.', 'คำขอเข้าร่วม การอนุมัติ และบัดดี้ใหม่จะแสดงที่นี่')} />}
      {data && data.length > 0 && (
        <ul className="flex flex-col divide-y divide-line rounded-card border-[1.5px] border-ink bg-paper">
          <AnimatePresence initial={false}>
            {data.map((n) => {
              const Icon = ICONS[n.type] ?? Bell
              const text = t(`notif.${n.type}` as never, { actor: n.actor?.display_name ?? tx('Someone', 'มีคน'), title: n.data?.title ?? tx('an activity', 'กิจกรรม'), status: n.data?.status ? t(`act.uni.${n.data.status}` as never) : '' })
              return (
                <motion.li key={n.id} layout initial={{ opacity: 0, backgroundColor: '#EBE5FD' }} animate={{ opacity: 1, backgroundColor: 'rgba(0,0,0,0)' }} transition={{ duration: 0.8 }}>
                  <Link to={href(n)} onClick={() => open(n)} className="flex items-start gap-3.5 px-4 py-4 hover:bg-sand">
                    <span className="relative">
                      {n.actor ? <Avatar path={n.actor.avatar_path} name={n.actor.display_name} size={42} /> :
                        <span className="flex size-[42px] items-center justify-center rounded-full bg-sand"><Icon className="size-5" /></span>}
                      {n.actor && <span className="absolute -right-1 -bottom-1 flex size-5 items-center justify-center rounded-full border-2 border-paper bg-ink text-lime"><Icon className="size-3" aria-hidden /></span>}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={clsx('block text-[15px]', !n.read_at ? 'font-semibold text-ink' : 'text-ink-2')}>{text}</span>
                      {n.type === 'activity_cancelled' && n.data?.reason && <span className="mt-0.5 block text-sm text-ink-2">“{n.data.reason}”</span>}
                      <span className="text-[13px] text-ink-3">{relativeTime(n.created_at, lang)}</span>
                    </span>
                    {!n.read_at && <span className="mt-2 size-2.5 shrink-0 rounded-full bg-violet" aria-label={tx('Unread', 'ยังไม่อ่าน')} />}
                  </Link>
                </motion.li>
              )
            })}
          </AnimatePresence>
        </ul>
      )}
    </div>
  )
}
