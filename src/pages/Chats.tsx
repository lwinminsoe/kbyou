import { Link } from 'react-router'
import { categoryMeta } from '../lib/domain'
import { Empty, ErrorNote, PageHeader, Spinner, Badge } from '../components/ui'
import { must, useAsync } from '../lib/hooks'
import { relativeTime, dayStamp } from '../lib/format'
import { useI18n } from '../lib/i18n'
import { supabase } from '../lib/supabase'

export default function Chats() {
  const { lang, t, tx } = useI18n()
  const { data, error, loading, reload } = useAsync(async () => must(await supabase.rpc('my_chats')), [])
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={t('nav.chats')} sub={tx('One group per activity. You get in when the organizer approves you.', 'หนึ่งกลุ่มต่อหนึ่งกิจกรรม คุณจะเข้ากลุ่มได้เมื่อผู้จัดอนุมัติ')} />
      {loading && !data && <Spinner />}
      {error && <ErrorNote message={error} onRetry={reload} />}
      {data && data.length === 0 && (
        <Empty title={tx('No group chats yet', 'ยังไม่มีแชทกลุ่ม')} body={tx('Ask to join an activity. Once the organizer approves you, its group chat appears here.', 'ขอเข้าร่วมกิจกรรม เมื่อผู้จัดอนุมัติ แชทกลุ่มจะแสดงที่นี่')}
          action={<Link to="/app" className="inline-flex min-h-11 items-center rounded-full bg-ink px-5 font-semibold text-paper hover:bg-violet-deep">{tx('Explore activities', 'สำรวจกิจกรรม')}</Link>} />
      )}
      {data && data.length > 0 && (
        <ul className="flex flex-col divide-y divide-line rounded-card border-[1.5px] border-ink bg-paper">
          {data.map((c) => {
            const m = categoryMeta(c.category)
            const s = dayStamp(c.starts_at, lang)
            return (
              <li key={c.group_id}>
                <Link to={`/app/chats/${c.group_id}`} className="flex items-center gap-4 px-4 py-4 hover:bg-sand focus-visible:bg-sand">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-full" style={{ background: m.bg, color: m.fg }}>
                    <m.icon className="size-5" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate font-semibold">{c.title}</span>
                      {c.status === 'cancelled' && <Badge tone="coral">{t('act.cancelled')}</Badge>}
                    </span>
                    <span className="block truncate text-sm text-ink-2">
                      {c.last_body != null ? <>{c.last_sender}: {c.last_body || tx('Sent an attachment', 'ส่งไฟล์แนบ')}</> : tx(`${c.member_count} members · ${s.weekday} ${s.day} ${s.month}`, `สมาชิก ${c.member_count} คน · ${s.weekday} ${s.day} ${s.month}`)}
                    </span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-1">
                    {c.last_at && <span className="text-[12px] text-ink-3">{relativeTime(c.last_at, lang)}</span>}
                    {c.unread > 0 && <span className="min-w-6 rounded-full bg-violet px-1.5 text-center text-[12px] leading-6 font-bold text-paper tabular" aria-label={tx(`${c.unread} unread`, `ยังไม่อ่าน ${c.unread}`)}>{c.unread}</span>}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
