import { useState } from 'react'
import { Link } from 'react-router'
import { motion } from 'motion/react'
import { EyeOff, Eye, KeyRound, Check, X, BadgeCheck } from 'lucide-react'
import { AttachmentView, type Attachment } from '../components/Attachment'
import { useToast } from '../components/toast'
import { Avatar, Badge, Button, Empty, ErrorNote, Field, Input, PageHeader, Select, Spinner } from '../components/ui'
import { must, useAsync } from '../lib/hooks'
import { relativeTime, longDate } from '../lib/format'
import { memberLabel, useI18n } from '../lib/i18n'
import { rovingKeyDown } from '../lib/a11y'
import { errorMessage, supabase } from '../lib/supabase'

type Tab = 'reports' | 'activities' | 'organizers' | 'identity' | 'audit'

export default function Moderation() {
  const { t, tx } = useI18n()
  const [tab, setTab] = useState<Tab>('reports')
  const tabs: [Tab, string][] = [['reports', tx('Reports', 'รายงาน')], ['activities', tx('Activities', 'กิจกรรม')], ['organizers', tx('Verification', 'การยืนยัน')], ['identity', tx('Student ID lookup', 'ค้นหารหัสนักศึกษา')], ['audit', tx('Audit log', 'บันทึกการตรวจสอบ')]]
  return (
    <div>
      <PageHeader title={t('nav.moderation')} sub={tx('Every action here is recorded in the audit log. AI flagging is not enabled; all decisions are made by people.', 'ทุกการกระทำที่นี่ถูกบันทึกไว้ ไม่มีการใช้ AI ตัดสิน ทุกการตัดสินใจทำโดยคน')} />
      <div role="tablist" aria-label={t('nav.moderation')} onKeyDown={rovingKeyDown} className="-mx-4 mb-8 flex gap-1 overflow-x-auto border-b border-line px-4 md:mx-0 md:px-0">
        {tabs.map(([id, label]) => (
          <button key={id} type="button" role="tab" id={`mod-tab-${id}`} aria-selected={tab === id} aria-controls="mod-panel" tabIndex={tab === id ? 0 : -1} onClick={() => setTab(id)}
            className={`relative min-h-12 shrink-0 px-4 font-semibold whitespace-nowrap ${tab === id ? 'text-ink' : 'text-ink-3 hover:text-ink'}`}>
            {label}{tab === id && <motion.span layoutId="mod-tab" className="absolute inset-x-2 -bottom-px h-[3px] rounded-full bg-brand" />}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="mod-panel" aria-labelledby={`mod-tab-${tab}`}>
        {tab === 'reports' && <Reports />}
        {tab === 'activities' && <Activities />}
        {tab === 'organizers' && <Organizers />}
        {tab === 'identity' && <Identity />}
        {tab === 'audit' && <Audit />}
      </div>
    </div>
  )
}

type Tx = (en: string, th: string) => string
const REASONS: Record<string, [string, string]> = {
  spam: ['Spam', 'สแปม'], harassment: ['Harassment', 'การคุกคาม'], inappropriate: ['Inappropriate', 'ไม่เหมาะสม'],
  unsafe: ['Safety concern', 'ไม่ปลอดภัย'], impersonation: ['Impersonation', 'แอบอ้างตัวตน'], other: ['Other', 'อื่นๆ'],
}
const reasonLabel = (r: string, tx: Tx) => (REASONS[r] ? tx(...REASONS[r]) : r)
const AUDIT: Record<string, [string, string]> = {
  hide_message: ['hide message', 'ซ่อนข้อความ'], unhide_message: ['unhide message', 'เลิกซ่อนข้อความ'],
  hide_activity: ['hide activity', 'ซ่อนกิจกรรม'], unhide_activity: ['unhide activity', 'เลิกซ่อนกิจกรรม'],
  reveal_student_id: ['reveal student id', 'ดูรหัสนักศึกษา'], resolve_report: ['resolve report', 'จัดการรายงาน'],
  university_approval: ['university approval', 'การอนุมัติของมหาวิทยาลัย'], verify_organizer: ['verify organizer', 'ยืนยันผู้จัด'],
  unverify_organizer: ['unverify organizer', 'ยกเลิกการยืนยันผู้จัด'], verify_identity: ['verify identity', 'ยืนยันตัวตน'], unverify_identity: ['unverify identity', 'ยกเลิกการยืนยันตัวตน'],
}
const auditLabel = (a: string, tx: Tx) => (AUDIT[a] ? tx(...AUDIT[a]) : a.replaceAll('_', ' '))

type ReportRow = { id: string; target_type: string; target_id: string; reason: string; details: string | null; status: string; created_at: string; reporter: { display_name: string } | null }

function Reports() {
  const { lang, tx } = useI18n()
  const toast = useToast()
  const [status, setStatus] = useState<'open' | 'resolved' | 'dismissed'>('open')
  const { data, error, loading, reload } = useAsync(async () => {
    const rows = must(await supabase.from('reports').select('*, reporter:profiles!reports_reporter_id_fkey(display_name)').eq('status', status).order('created_at', { ascending: false })) as unknown as ReportRow[]
    const actIds = rows.filter((r) => r.target_type === 'activity').map((r) => r.target_id)
    const userIds = rows.filter((r) => r.target_type === 'user').map((r) => r.target_id)
    const [acts, users] = await Promise.all([
      actIds.length ? supabase.from('activities').select('id, title, is_hidden').in('id', actIds) : Promise.resolve({ data: [], error: null }),
      userIds.length ? supabase.from('profiles').select('id, display_name').in('id', userIds) : Promise.resolve({ data: [], error: null }),
    ])
    const msgs = await Promise.all(rows.filter((r) => r.target_type === 'message').map(async (r) => {
      const res = await supabase.rpc('mod_get_message', { p_message: Number(r.target_id) })
      const msg = res.data?.[0]
      // Files of reported messages are readable by moderators as evidence (and only then).
      const files = msg ? (await supabase.from('message_attachments').select('id, storage_path, file_name, mime_type, size_bytes').eq('message_id', msg.id)).data ?? [] : []
      return [r.target_id, msg ? { ...msg, files: files as Attachment[] } : undefined] as const
    }))
    return {
      rows,
      acts: new Map((must(acts) ?? []).map((a) => [a.id, a])),
      users: new Map((must(users) ?? []).map((u) => [u.id, u])),
      msgs: new Map(msgs),
    }
  }, [status])

  async function resolve(id: string, s: 'resolved' | 'dismissed') {
    const note = (document.getElementById(`note-${id}`) as HTMLInputElement | null)?.value
    const { error } = await supabase.rpc('mod_resolve_report', { p_report: id, p_status: s, p_note: note || undefined })
    if (error) return toast('error', errorMessage(error))
    toast('success', s === 'resolved' ? tx('Report resolved.', 'จัดการรายงานแล้ว') : tx('Report dismissed.', 'ยกเลิกรายงานแล้ว'))
    reload(true)
  }

  return (
    <div>
      <div className="mb-5 flex gap-2">
        {(['open', 'resolved', 'dismissed'] as const).map((s) => (
          <button key={s} onClick={() => setStatus(s)} aria-pressed={status === s}
            className={`min-h-10 rounded-full border-[1.5px] px-4 text-sm font-semibold capitalize ${status === s ? 'border-ink bg-ink text-paper' : 'border-line bg-paper text-ink-2'}`}>{({ open: tx('Open', 'รอดำเนินการ'), resolved: tx('Resolved', 'จัดการแล้ว'), dismissed: tx('Dismissed', 'ยกเลิกแล้ว') })[s]}</button>
        ))}
      </div>
      {loading && !data && <Spinner />}
      {error && <ErrorNote message={error} onRetry={reload} />}
      {data && data.rows.length === 0 && <Empty title={tx('No reports here', 'ไม่มีรายงาน')} />}
      <ul className="flex flex-col gap-4">
        {data?.rows.map((r) => {
          const act = data.acts.get(r.target_id)
          const user = data.users.get(r.target_id)
          const msg = data.msgs.get(r.target_id)
          return (
            <li key={r.id} className="rounded-card bg-paper ring-1 ring-line p-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="danger">{reasonLabel(r.reason, tx)}</Badge>
                <Badge>{({ activity: tx('Activity', 'กิจกรรม'), user: tx('Person', 'บุคคล'), message: tx('Message', 'ข้อความ') } as Record<string, string>)[r.target_type] ?? r.target_type}</Badge>
                <span className="text-[13px] text-ink-3">{tx('by', 'โดย')} {r.reporter?.display_name ?? '—'} · {relativeTime(r.created_at, lang)}</span>
              </div>
              <div className="mt-3">
                {r.target_type === 'activity' && (act ? <Link className="font-semibold underline" to={`/app/activity/${act.id}`}>{act.title}</Link> : <span className="text-ink-3">{tx('Activity deleted', 'กิจกรรมถูกลบแล้ว')}</span>)}
                {r.target_type === 'user' && <span className="font-semibold">{user?.display_name ?? tx('Unknown user', 'ไม่พบผู้ใช้')}</span>}
                {r.target_type === 'message' && (msg ? (
                  <blockquote className="border-l-[3px] border-line pl-3">
                    <p className="text-[13px] text-ink-3">{msg.sender_name} · {msg.activity_title}{msg.is_hidden ? tx(' · hidden', ' · ซ่อนแล้ว') : ''}</p>
                    {msg.files.length > 0 && <div className="mt-2 flex max-w-sm flex-col">{msg.files.map((a) => <AttachmentView key={a.id} a={a} />)}</div>}
                    {msg.body ? <p>{msg.body}</p> : !msg.files.length && <p className="text-ink-3">{tx('(attachment)', '(ไฟล์แนบ)')}</p>}
                  </blockquote>
                ) : <span className="text-ink-3">{tx('Message not found', 'ไม่พบข้อความ')}</span>)}
              </div>
              {r.details && <p className="mt-2 text-[15px] text-ink-2">“{r.details}”</p>}
              {status === 'open' && (
                <div className="mt-4 flex flex-col gap-3 border-t border-line pt-4">
                  <div className="flex flex-wrap gap-2">
                    {act && <ActionBtn label={act.is_hidden ? tx('Unhide activity', 'เลิกซ่อนกิจกรรม') : tx('Hide activity', 'ซ่อนกิจกรรม')} icon={act.is_hidden ? Eye : EyeOff}
                      run={() => supabase.rpc('mod_set_activity_hidden', { p_activity: act.id, p_hidden: !act.is_hidden, p_reason: `Report: ${r.reason}` })} done={() => reload(true)} />}
                    {msg && <ActionBtn label={msg.is_hidden ? tx('Unhide message', 'เลิกซ่อนข้อความ') : tx('Hide message', 'ซ่อนข้อความ')} icon={msg.is_hidden ? Eye : EyeOff}
                      run={() => supabase.rpc('mod_hide_message', { p_message: msg.id, p_hidden: !msg.is_hidden })} done={() => reload(true)} />}
                  </div>
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                    <div className="flex-1"><Field label={tx('Resolution note', 'บันทึกการจัดการ')} htmlFor={`note-${r.id}`}><Input id={`note-${r.id}`} maxLength={500} /></Field></div>
                    <Button variant="ghost" onClick={() => resolve(r.id, 'dismissed')}><X className="size-4" />{tx('Dismiss', 'ยกเลิกรายงาน')}</Button>
                    <Button onClick={() => resolve(r.id, 'resolved')}><Check className="size-4" />{tx('Resolve', 'จัดการแล้ว')}</Button>
                  </div>
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function ActionBtn({ label, icon: Icon, run, done }: { label: string; icon: typeof Eye; run: () => PromiseLike<{ error: unknown }>; done: () => void }) {
  const toast = useToast()
  const { tx } = useI18n()
  const [busy, setBusy] = useState(false)
  return <Button size="sm" variant="secondary" busy={busy} onClick={async () => {
    setBusy(true); const { error } = await run(); setBusy(false)
    if (error) return toast('error', errorMessage(error))
    toast('success', tx('Done.', 'เรียบร้อย')); done()
  }}><Icon className="size-4" />{label}</Button>
}

function Activities() {
  const { lang, tx } = useI18n()
  const toast = useToast()
  const { data, error, loading, reload } = useAsync(async () => must(await supabase.from('activities')
    .select('id, title, starts_at, status, is_hidden, hidden_reason, university_approval, requires_university_approval, is_demo, organizer:profiles!activities_organizer_id_fkey(display_name)')
    .order('university_approval', { ascending: false }).order('starts_at').limit(200)) as unknown as {
      id: string; title: string; starts_at: string; status: string; is_hidden: boolean; university_approval: 'not_required' | 'pending' | 'approved' | 'rejected'; is_demo: boolean; organizer: { display_name: string } }[], [])
  async function setApproval(id: string, s: 'not_required' | 'pending' | 'approved' | 'rejected') {
    const { error } = await supabase.rpc('mod_set_university_approval', { p_activity: id, p_status: s })
    if (error) return toast('error', errorMessage(error))
    toast('success', tx('University approval updated. The organizer was notified.', 'อัปเดตการอนุมัติของมหาวิทยาลัยแล้ว และแจ้งผู้จัดเรียบร้อย'))
    reload(true)
  }
  if (loading && !data) return <Spinner />
  if (error) return <ErrorNote message={error} onRetry={reload} />
  return (
    <div className="overflow-x-auto rounded-card bg-paper ring-1 ring-line">
      <table className="w-full min-w-[760px] text-left text-[15px]">
        <thead className="border-b border-line text-[13px] text-ink-3"><tr><th className="p-3 font-semibold">{tx('Activity', 'กิจกรรม')}</th><th className="p-3 font-semibold">{tx('Date', 'วันที่')}</th><th className="p-3 font-semibold">{tx('University approval', 'การอนุมัติของมหาวิทยาลัย')}</th><th className="p-3 font-semibold">{tx('Visibility', 'การแสดงผล')}</th></tr></thead>
        <tbody className="divide-y divide-line">
          {data!.map((a) => (
            <tr key={a.id} className={a.is_hidden ? 'bg-danger-soft' : ''}>
              <td className="p-3"><Link to={`/app/activity/${a.id}`} className="font-semibold hover:underline">{a.title}</Link><div className="text-[13px] text-ink-3">{a.organizer.display_name}{a.status === 'cancelled' ? tx(' · cancelled', ' · ยกเลิก') : ''}{a.is_demo ? tx(' · demo', ' · ตัวอย่าง') : ''}</div></td>
              <td className="p-3 text-sm whitespace-nowrap">{longDate(a.starts_at, lang)}</td>
              <td className="p-3">
                <label className="sr-only" htmlFor={`ua-${a.id}`}>{tx('University approval for', 'การอนุมัติของมหาวิทยาลัยสำหรับ')} {a.title}</label>
                <Select id={`ua-${a.id}`} value={a.university_approval} onChange={(e) => setApproval(a.id, e.target.value as never)} className="min-h-9 py-1 text-sm">
                  <option value="not_required">{tx('Not required', 'ไม่ต้องอนุมัติ')}</option><option value="pending">{tx('Pending', 'รออนุมัติ')}</option><option value="approved">{tx('Approved', 'อนุมัติแล้ว')}</option><option value="rejected">{tx('Rejected', 'ไม่อนุมัติ')}</option>
                </Select>
              </td>
              <td className="p-3"><ActionBtn label={a.is_hidden ? tx('Unhide', 'เลิกซ่อน') : tx('Hide', 'ซ่อน')} icon={a.is_hidden ? Eye : EyeOff}
                run={() => supabase.rpc('mod_set_activity_hidden', { p_activity: a.id, p_hidden: !a.is_hidden, p_reason: 'Moderator review' })} done={() => reload(true)} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Organizers() {
  const toast = useToast()
  const { tx, lang } = useI18n()
  const [clubFor, setClubFor] = useState<Record<string, string>>({})
  const { data, error, loading, reload } = useAsync(async () => {
    const [orgs, clubs, people] = await Promise.all([
      supabase.from('organizers').select('*, person:profiles!organizers_user_id_fkey(display_name, avatar_path, member_type), club:clubs(name)')
        .or('verified.eq.true,verification_requested_at.not.is.null').order('verification_requested_at', { ascending: false, nullsFirst: false }),
      supabase.from('clubs').select('id, name').order('name'),
      // Teacher/staff identities waiting for a moderator
      supabase.from('profiles').select('id, display_name, avatar_path, member_type').in('member_type', ['teacher', 'staff']).eq('identity_verified', false),
    ])
    return {
      orgs: must(orgs) as unknown as { user_id: string; title: string | null; verified: boolean; club_id: string | null; club: { name: string } | null; person: { display_name: string; avatar_path: string | null } }[],
      clubs: must(clubs),
      people: must(people) as { id: string; display_name: string; avatar_path: string | null; member_type: 'teacher' | 'staff' }[],
    }
  }, [])
  if (loading && !data) return <Spinner />
  if (error) return <ErrorNote message={error} onRetry={reload} />

  async function verifyIdentity(id: string, verified: boolean) {
    const { error } = await supabase.rpc('mod_set_identity_verified', { p_user: id, p_verified: verified })
    if (error) return toast('error', errorMessage(error))
    toast('success', tx('Identity verified.', 'ยืนยันตัวตนแล้ว')); reload(true)
  }

  return (
    <div className="flex flex-col gap-10">
      <section aria-labelledby="org-h">
        <h2 id="org-h" className="mb-1 text-2xl font-extrabold">{tx('Organizers and clubs', 'ผู้จัดและชมรม')}</h2>
        <p className="mb-4 text-sm text-ink-2">{tx('A verified organizer can post as the club you assign. Nobody can assign a club to themselves.', 'ผู้จัดที่ยืนยันแล้วโพสต์ในนามชมรมที่คุณกำหนดได้ ไม่มีใครกำหนดชมรมให้ตัวเองได้')}</p>
        {!data!.orgs.length ? <Empty title={tx('No verification requests', 'ไม่มีคำขอยืนยัน')} /> : (
          <ul className="flex flex-col divide-y divide-line rounded-card bg-paper ring-1 ring-line">
            {data!.orgs.map((o) => (
              <li key={o.user_id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <Avatar path={o.person.avatar_path} name={o.person.display_name} size={40} />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{o.person.display_name} {o.verified && <BadgeCheck className="inline size-4 text-brand" aria-label={tx('Verified', 'ยืนยันแล้ว')} />}</p>
                  <p className="text-sm text-ink-2">{o.title ?? tx('No group given', 'ไม่ได้ระบุกลุ่ม')}{o.club ? ` · ${o.club.name}` : ''}</p>
                </div>
                {!o.verified && (
                  <>
                    <label className="sr-only" htmlFor={`club-${o.user_id}`}>{tx('Club for', 'ชมรมของ')} {o.person.display_name}</label>
                    <Select id={`club-${o.user_id}`} className="min-h-9 w-48 py-1 text-sm" value={clubFor[o.user_id] ?? o.club_id ?? ''}
                      onChange={(e) => setClubFor((x) => ({ ...x, [o.user_id]: e.target.value }))}>
                      <option value="">{tx('No club', 'ไม่มีชมรม')}</option>
                      {data!.clubs.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </Select>
                  </>
                )}
                <Button size="sm" variant={o.verified ? 'ghost' : 'brand'} onClick={async () => {
                  const club = clubFor[o.user_id] ?? o.club_id ?? ''
                  const { error } = await supabase.rpc('mod_set_organizer_verified', { p_user: o.user_id, p_verified: !o.verified, p_title: o.title ?? undefined, p_club: club || undefined })
                  if (error) return toast('error', errorMessage(error))
                  toast('success', o.verified ? tx('Verification removed.', 'ยกเลิกการยืนยันแล้ว') : tx('Organizer verified.', 'ยืนยันผู้จัดแล้ว')); reload(true)
                }}>{o.verified ? tx('Remove badge', 'ยกเลิกการยืนยัน') : tx('Verify', 'ยืนยัน')}</Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="id-h">
        <h2 id="id-h" className="mb-1 text-2xl font-extrabold">{tx('Teacher and staff identities', 'ตัวตนอาจารย์และบุคลากร')}</h2>
        <p className="mb-4 text-sm text-ink-2">{tx('These accounts say they are teachers or staff. They show as “unverified” until you confirm them through a university channel.', 'บัญชีเหล่านี้ระบุว่าเป็นอาจารย์หรือบุคลากร จะแสดงว่า “ยังไม่ยืนยัน” จนกว่าคุณจะยืนยันผ่านช่องทางของมหาวิทยาลัย')}</p>
        {!data!.people.length ? <Empty title={tx('No identities waiting', 'ไม่มีตัวตนที่รอยืนยัน')} /> : (
          <ul className="flex flex-col divide-y divide-line rounded-card bg-paper ring-1 ring-line">
            {data!.people.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <Avatar path={p.avatar_path} name={p.display_name} size={40} />
                <div className="min-w-0 flex-1"><p className="font-semibold">{p.display_name}</p><p className="text-sm text-ink-2">{memberLabel(p.member_type, false, lang)}</p></div>
                <Button size="sm" variant="brand" onClick={() => verifyIdentity(p.id, true)}>{tx('Verify identity', 'ยืนยันตัวตน')}</Button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function Identity() {
  const { tx } = useI18n()
  const [query, setQuery] = useState('')
  const [reason, setReason] = useState('')
  const [result, setResult] = useState<{ name: string; sid: string | null } | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const people = useAsync(async () => query.trim().length < 2 ? [] :
    must(await supabase.from('profiles').select('id, display_name, faculty').ilike('display_name', `%${query.trim()}%`).limit(10)), [query])
  async function reveal(id: string, name: string) {
    setErr(null); setResult(null)
    const { data, error } = await supabase.rpc('mod_reveal_student_id', { p_user: id, p_reason: reason })
    if (error) return setErr(errorMessage(error))
    setResult({ name, sid: data })
  }
  return (
    <div className="max-w-2xl">
      <p className="mb-5 rounded-[10px] bg-peach-soft px-4 py-3 text-sm">{tx('Student IDs are hidden everywhere else in KBYOU. Look one up only when needed to resolve a safety report or verify identity. Your name, the person and your reason are logged.', 'รหัสนักศึกษาถูกซ่อนในทุกส่วนของ KBYOU ค้นหาเฉพาะเมื่อจำเป็นต่อการจัดการรายงานด้านความปลอดภัยหรือยืนยันตัวตน ชื่อของคุณ บุคคลที่ค้นหา และเหตุผลจะถูกบันทึกไว้')}</p>
      <div className="flex flex-col gap-4">
        <Field label={tx('Reason for lookup (required, logged)', 'เหตุผลในการค้นหา (บังคับ และถูกบันทึก)')} htmlFor="reason"><Input id="reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={280} /></Field>
        <Field label={tx('Find person by display name', 'ค้นหาจากชื่อที่แสดง')} htmlFor="who"><Input id="who" value={query} onChange={(e) => setQuery(e.target.value)} /></Field>
        <ul className="flex flex-col divide-y divide-line">
          {(people.data ?? []).map((p) => (
            <li key={p.id} className="flex items-center gap-3 py-2">
              <span className="flex-1">{p.display_name}<span className="text-sm text-ink-3">{p.faculty ? ` · ${p.faculty}` : ''}</span></span>
              <Button size="sm" variant="secondary" onClick={() => reveal(p.id, p.display_name)}><KeyRound className="size-4" />{tx('Reveal student ID', 'แสดงรหัสนักศึกษา')}</Button>
            </li>
          ))}
        </ul>
        {err && <ErrorNote message={err} />}
        {result && <p className="rounded-[10px] bg-paper ring-1 ring-line px-4 py-3">{result.name}: <strong className="tabular">{result.sid ?? tx('No student ID on file', 'ไม่มีรหัสนักศึกษาในระบบ')}</strong></p>}
      </div>
    </div>
  )
}

function Audit() {
  const { lang, tx } = useI18n()
  const { data, error, loading, reload } = useAsync(async () => must(await supabase.from('moderation_audit')
    .select('*, moderator:profiles!moderation_audit_moderator_id_fkey(display_name)').order('created_at', { ascending: false }).limit(100)) as unknown as
    { id: number; action: string; target_id: string | null; note: string | null; created_at: string; moderator: { display_name: string } }[], [])
  if (loading && !data) return <Spinner />
  if (error) return <ErrorNote message={error} onRetry={reload} />
  if (!data!.length) return <Empty title={tx('No moderator actions yet', 'ยังไม่มีการดำเนินการของผู้ดูแล')} />
  return (
    <ul className="flex flex-col divide-y divide-line rounded-card border-[1.5px] border-line bg-paper">
      {data!.map((a) => (
        <li key={a.id} className="flex flex-wrap gap-x-3 px-4 py-3 text-[15px]">
          <span className="font-semibold">{a.moderator.display_name}</span>
          <span className="text-ink-2">{auditLabel(a.action, tx)}</span>
          {a.note && <span className="text-ink-3">“{a.note}”</span>}
          <span className="ml-auto text-[13px] text-ink-3">{relativeTime(a.created_at, lang)}</span>
        </li>
      ))}
    </ul>
  )
}
