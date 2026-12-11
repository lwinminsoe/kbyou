import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowLeft, BadgeCheck, CalendarDays, Clock, Flag, Languages, MapPin, MessagesSquare, Pencil, Sprout, Users,
  Landmark, Check, X, Ban, HeartHandshake, Info,
} from 'lucide-react'
import { Cover } from '../components/Cover'
import { Dialog } from '../components/Dialog'
import { ReportDialog } from '../components/ReportDialog'
import { BondMoment } from '../components/BondMoment'
import { SignalList } from '../components/ActivityCard'
import { useToast } from '../components/toast'
import { Avatar, Badge, Button, ErrorNote, Field, Spinner, Textarea } from '../components/ui'
import { useAuth } from '../lib/auth'
import { ACTIVITY_SELECT, categoryMeta, isPast, spotsLeft, type ActivityBuddy, type ActivityWithOrganizer, type PersonCard } from '../lib/domain'
import { longDate, relativeTime, timeRange } from '../lib/format'
import { must, useAsync } from '../lib/hooks'
import { languageName, memberLabel, useI18n } from '../lib/i18n'
import { signalsFor } from '../lib/recommend'
import { errorMessage, supabase } from '../lib/supabase'

const PERSON = 'id, display_name, avatar_path, member_type, identity_verified, faculty, academic_year, is_demo'

export default function ActivityDetail() {
  const { id = '' } = useParams()
  const { session, prefs, profile } = useAuth()
  const { t, tx, lang } = useI18n()
  const toast = useToast()
  const navigate = useNavigate()
  const me = session?.user.id
  const [joinOpen, setJoinOpen] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [justSent, setJustSent] = useState(false)
  const [bond, setBond] = useState<PersonCard | null>(null)

  const { data, error, loading, reload } = useAsync(async () => {
    const act = must(await supabase.from('activities').select(ACTIVITY_SELECT).eq('id', id).maybeSingle()) as unknown as ActivityWithOrganizer | null
    if (!act) return null
    const isOrg = act.organizer_id === me
    const [mine, reqs, people, buddies, chat] = await Promise.all([
      supabase.from('activity_join_requests').select('*').eq('activity_id', id).eq('user_id', me!).maybeSingle(),
      isOrg ? supabase.from('activity_join_requests').select(`*, person:profiles!activity_join_requests_user_id_fkey(${PERSON})`)
        .eq('activity_id', id).eq('status', 'pending').order('created_at') : Promise.resolve({ data: [], error: null }),
      supabase.from('participations').select(`role, joined_at, person:profiles!participations_user_id_fkey(${PERSON})`).eq('activity_id', id).order('joined_at'),
      supabase.rpc('activity_buddies', { p_activity: id }),
      supabase.from('chat_groups').select('id').eq('activity_id', id).maybeSingle(),
    ])
    return {
      act, isOrg,
      mine: must(mine),
      requests: (must(reqs) ?? []) as unknown as { id: string; message: string | null; looking_for_buddy: boolean; created_at: string; person: PersonRow }[],
      people: (must(people) ?? []) as unknown as { role: string; person: PersonRow }[],
      buddies: (must(buddies) ?? []) as ActivityBuddy[],
      chatId: chat.data?.id ?? null,
    }
  }, [id, me])

  if (loading && !data) return <Spinner label={t('common.loading')} />
  if (error) return <ErrorNote message={error} onRetry={reload} />
  if (!data) return <div className="py-16"><h1 className="text-3xl font-bold">{tx('Activity not found', 'ไม่พบกิจกรรม')}</h1><p className="mt-2 text-ink-2">{tx('It may have been removed or hidden by a moderator.', 'กิจกรรมอาจถูกลบหรือถูกผู้ดูแลซ่อนไว้')}</p><Link to="/app" className="mt-4 inline-block font-semibold text-brand-deep underline">{tx('Back to Explore', 'กลับไปหน้าสำรวจ')}</Link></div>

  const { act: a, isOrg, mine, requests, people, buddies, chatId } = data
  const left = spotsLeft(a)
  const past = isPast(a)
  const status = mine?.status
  const meta = categoryMeta(a.category)
  const canRequest = !isOrg && a.status === 'published' && !past && left > 0 && (!status || status === 'withdrawn')
  const inGroup = isOrg || status === 'approved'

  async function respond(reqId: string, approve: boolean) {
    setBusyId(`${reqId}:${approve}`)
    const { error } = await supabase.rpc('respond_join_request', { p_request: reqId, p_approve: approve })
    setBusyId(null)
    if (error) return toast('error', errorMessage(error))
    toast('success', approve ? tx('Approved — they can now see the group chat.', 'อนุมัติแล้ว — เขาเข้าแชทกลุ่มได้แล้ว') : tx('Request declined.', 'ปฏิเสธคำขอแล้ว'))
    reload(true)
  }

  async function leave() {
    const { error } = await supabase.rpc('leave_activity', { p_activity: a.id })
    if (error) return toast('error', errorMessage(error))
    toast('success', status === 'approved' ? tx('You left the activity.', 'คุณออกจากกิจกรรมแล้ว') : tx('Request withdrawn.', 'ถอนคำขอแล้ว'))
    reload(true)
  }

  async function connect(person: ActivityBuddy) {
    setBusyId(person.id)
    const { data: res, error } = await supabase.rpc('send_buddy_request', { p_to: person.id, p_activity: a.id })
    setBusyId(null)
    if (error) return toast('error', errorMessage(error))
    if ((res as { status: string }).status === 'matched') setBond(person)
    else toast('success', tx(`Request sent to ${person.display_name}.`, `ส่งคำขอถึง ${person.display_name} แล้ว`))
    reload(true)
  }

  return (
    <article className="pb-24 lg:pb-0">
      <button type="button" onClick={() => navigate(-1)} className="mb-5 inline-flex min-h-10 items-center gap-1.5 rounded-full pr-3 text-sm font-semibold text-ink-2 hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden />{t('common.back')}
      </button>

      {/* Immersive hero: the photo carries the mood, the title sits on a legibility scrim. */}
      <header className="relative isolate mb-10 overflow-hidden rounded-[20px] bg-ink text-paper">
        <div className="aspect-[4/5] sm:aspect-[16/9] lg:aspect-[24/9]">
          <Cover id={a.id} category={a.category} title={a.title} coverPath={a.cover_path} ratio={24 / 9} sizes="100vw" eager />
        </div>
        <div aria-hidden className="absolute inset-0 bg-[linear-gradient(to_top,rgb(24_24_24/0.92)_0%,rgb(24_24_24/0.72)_40%,rgb(24_24_24/0.2)_78%,rgb(24_24_24/0)_100%)]" />
        <div className="absolute top-4 left-4 flex flex-wrap gap-2">
          <Badge className="bg-paper text-ink"><meta.icon className="size-3.5" aria-hidden />{t(`cat.${a.category}` as never)}</Badge>
          {a.is_demo && <span className="inline-flex items-center rounded-full bg-ink/75 px-2.5 py-0.5 text-[12.5px] font-semibold text-paper">{t('act.demo')}</span>}
        </div>
        <div className="absolute inset-x-0 bottom-0 p-6 sm:p-9 lg:p-12">
          <p className="text-[15px] font-semibold text-peach">{longDate(a.starts_at, lang)} · {timeRange(a.starts_at, a.ends_at, lang)}</p>
          <h1 className="mt-2 max-w-4xl text-[clamp(2.6rem,6.5vw,5.5rem)] leading-[0.9] font-extrabold">{a.title}</h1>
          {a.status === 'cancelled' && <p className="mt-3"><Badge tone="danger"><Ban className="size-3.5" />{t('act.cancelled')}</Badge></p>}
          {a.is_hidden && <p className="mt-3"><Badge tone="danger">{tx('Hidden by moderators', 'ถูกผู้ดูแลซ่อน')}{a.hidden_reason ? `: ${a.hidden_reason}` : ''}</Badge></p>}
        </div>
      </header>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_380px] lg:gap-14">
        <div className="min-w-0">
          <dl className="grid grid-cols-1 gap-x-8 gap-y-5 border-b border-line pb-7 sm:grid-cols-2">
            <Fact icon={CalendarDays} label={tx('Date', 'วันที่')}>{longDate(a.starts_at, lang)}</Fact>
            <Fact icon={Clock} label={tx('Time', 'เวลา')}>{timeRange(a.starts_at, a.ends_at, lang)}</Fact>
            <Fact icon={MapPin} label={tx('Location', 'สถานที่')}>{a.location}</Fact>
            <Fact icon={Languages} label={tx('Languages', 'ภาษา')}>{a.languages.map((l) => languageName(l, lang)).join(', ')}</Fact>
            <Fact icon={Users} label={tx('Places', 'จำนวนที่')}>{tx(`${a.capacity} total`, `ทั้งหมด ${a.capacity} ที่`)} · <strong className={left === 0 ? 'text-danger' : ''}>{left === 0 ? t('act.full') : t('act.spotsLeft', { n: left })}</strong></Fact>
            {a.beginner_friendly && <Fact icon={Sprout} label={tx('Level', 'ระดับ')}>{t('act.beginner')}</Fact>}
          </dl>

          <div className="mt-6 max-w-[68ch] text-[17px] leading-relaxed whitespace-pre-line text-ink">{a.description}</div>

          <UniversityApproval status={a.university_approval} />

          {/* Activity-specific buddy matching ("Go together"): only among people in this activity who opted in. */}
          {!isOrg && (status === 'pending' || status === 'approved') && (
            <section aria-labelledby="go-with" className="mt-12 rounded-card bg-peach-soft p-5 ring-1 ring-peach md:p-6">
              <h2 id="go-with" className="flex items-center gap-2 text-[28px] leading-none font-extrabold"><HeartHandshake className="size-6 text-brand-deep" aria-hidden />{tx('Go together', 'ไปด้วยกัน')}</h2>
              <p className="mt-2 max-w-[60ch] text-ink-2">{tx('People going to this activity who also asked for company. Connecting here is just for this activity — it is separate from your general buddies.', 'คนที่จะไปกิจกรรมนี้และอยากมีเพื่อนไปด้วย การเชื่อมต่อตรงนี้เป็นเฉพาะกิจกรรมนี้ แยกจากบัดดี้ทั่วไปของคุณ')}</p>
              {buddies.length === 0 ? (
                <p className="mt-4 text-[15px] text-ink-3">{mine?.looking_for_buddy ? tx('No one else has asked for a buddy yet. We’ll show them here when they do.', 'ยังไม่มีใครขอหาเพื่อนไปด้วย จะแสดงที่นี่เมื่อมีคนขอ') : tx('You didn’t ask to be matched for this activity, so others can’t see you here.', 'คุณไม่ได้ขอให้จับคู่สำหรับกิจกรรมนี้ คนอื่นจึงไม่เห็นคุณที่นี่')}</p>
              ) : (
                <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {buddies.map((b) => (
                    <li key={b.id} className="flex items-center gap-3 rounded-card bg-paper p-3 ring-1 ring-line">
                      <Avatar path={b.avatar_path} name={b.display_name} size={44} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{b.display_name}</p>
                        <p className="truncate text-[13px] text-ink-3">{b.is_going ? tx('Going', 'ไปแน่นอน') : tx('Asked to join', 'ขอเข้าร่วมแล้ว')}{b.shared_categories.length + b.shared_languages.length > 0 ? tx(' · has things in common with you', ' · มีเรื่องเหมือนกันกับคุณ') : ''}</p>
                      </div>
                      {b.id !== me && <Button size="sm" variant="secondary" className="shrink-0" busy={busyId === b.id} onClick={() => connect(b)}>{tx('Go together', 'ไปด้วยกัน')}</Button>}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
          {canRequest && (
            <p className="mt-10 flex max-w-[60ch] items-start gap-2 text-[15px] text-ink-2">
              <HeartHandshake className="mt-0.5 size-5 shrink-0 text-brand-deep" aria-hidden />
              {tx('Coming alone? When you ask to join, tick “Match me with someone to go with” to see others who want company.', 'มาคนเดียวหรือเปล่า? ตอนขอเข้าร่วม ติ๊ก “หาเพื่อนไปด้วยกันให้ฉัน” เพื่อดูคนอื่นที่อยากมีเพื่อนไปด้วย')}
            </p>
          )}

          {/* Organizer: requests */}
          {isOrg && (
            <section aria-labelledby="reqs" className="mt-12">
              <h2 id="reqs" className="text-2xl font-bold">{tx('Join requests', 'คำขอเข้าร่วม')} <span className="text-ink-3 tabular">({requests.length})</span></h2>
              {requests.length === 0 ? <p className="mt-2 text-ink-2">{tx('No one is waiting. New requests appear here and in your notifications.', 'ยังไม่มีใครรอ คำขอใหม่จะแสดงที่นี่และในการแจ้งเตือน')}</p> : (
                <ul className="mt-4 flex flex-col gap-3">
                  <AnimatePresence initial={false}>
                    {requests.map((r) => (
                      <motion.li key={r.id} layout exit={{ opacity: 0, x: 40, transition: { duration: 0.25 } }}
                        className="flex flex-col gap-3 rounded-card border-[1.5px] border-line bg-paper p-4 sm:flex-row sm:items-center">
                        <div className="flex min-w-0 flex-1 items-start gap-3">
                          <Avatar path={r.person.avatar_path} name={r.person.display_name} size={44} />
                          <div className="min-w-0">
                            <p className="font-semibold">{r.person.display_name} <span className="font-normal text-ink-3">· {memberLabel(r.person.member_type, r.person.identity_verified, lang)}{r.person.faculty ? `, ${r.person.faculty}` : ''}</span></p>
                            {r.message && <p className="mt-1 text-[15px] text-ink-2">“{r.message}”</p>}
                            <p className="mt-1 text-[13px] text-ink-3">{relativeTime(r.created_at, lang)}{r.looking_for_buddy ? tx(' · looking for a buddy', ' · กำลังหาบัดดี้') : ''}</p>
                          </div>
                        </div>
                        <div className="flex gap-2 sm:shrink-0">
                          <Button size="sm" variant="ghost" busy={busyId === `${r.id}:false`} disabled={!!busyId} onClick={() => respond(r.id, false)}><X className="size-4" />{tx('Decline', 'ปฏิเสธ')}</Button>
                          <Button size="sm" variant="brand" busy={busyId === `${r.id}:true`} disabled={!!busyId || left === 0} onClick={() => respond(r.id, true)}><Check className="size-4" />{tx('Approve', 'อนุมัติ')}</Button>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              )}
              {left === 0 && requests.length > 0 && <p className="mt-3 text-sm text-ink-2">{tx('The activity is full. Edit it to add places before approving more people.', 'กิจกรรมเต็มแล้ว แก้ไขเพื่อเพิ่มจำนวนที่ก่อนอนุมัติเพิ่ม')}</p>}
            </section>
          )}

          {/* Participants: visible to members */}
          {inGroup && (
            <section aria-labelledby="people" className="mt-12">
              <h2 id="people" className="text-2xl font-bold">{tx("Who's going", 'ใครไปบ้าง')} <span className="text-ink-3 tabular">({people.length})</span></h2>
              <ul className="mt-4 flex flex-col divide-y divide-line">
                <AnimatePresence initial={false}>
                  {people.map((p) => (
                    <motion.li key={p.person.id} layout initial={{ opacity: 0, backgroundColor: '#FFDCC6' }} animate={{ opacity: 1, backgroundColor: 'rgba(221,247,122,0)' }}
                      transition={{ duration: 1.2 }} className="flex items-center gap-3 py-3">
                      <Avatar path={p.person.avatar_path} name={p.person.display_name} size={36} />
                      <span className="flex-1 font-medium">{p.person.display_name}</span>
                      {p.role === 'organizer' ? <Badge tone="ink">{t('act.organizer')}</Badge> : isOrg && (
                        <button type="button" className="text-sm font-semibold text-ink-3 underline-offset-2 hover:text-danger hover:underline"
                          onClick={async () => {
                            const { error } = await supabase.rpc('remove_participant', { p_activity: a.id, p_user: p.person.id })
                            if (error) toast('error', errorMessage(error)); else { toast('success', tx(`${p.person.display_name} was removed.`, `นำ ${p.person.display_name} ออกแล้ว`)); reload(true) }
                          }}>{tx('Remove', 'นำออก')}</button>
                      )}
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            </section>
          )}
        </div>

        {/* Action rail */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="ticket-notch overflow-hidden rounded-card bg-paper shadow-lift ring-1 ring-line">
            <div className="p-5">
              <p className="text-[13px] font-semibold text-ink-3">{t('act.organizer')}</p>
              <div className="mt-2 flex items-center gap-3">
                <Avatar path={a.organizer.avatar_path} name={a.organizer.display_name} size={44} />
                <div className="min-w-0">
                  <p className="flex items-center gap-1 font-semibold">{a.organizer.display_name}
                    {a.organizer.organizers?.verified && <BadgeCheck className="size-4 text-brand" aria-label={t('act.verified')} />}
                  </p>
                  <p className="truncate text-[13px] text-ink-3">{a.organizer.organizers?.verified ? (a.organizer.organizers.title ?? t('act.verified')) : memberLabel(a.organizer.member_type, a.organizer.identity_verified, lang)}</p>
                </div>
              </div>
              {a.club && (
                <p className="mt-3 text-[13px] text-ink-3">
                  {tx('Club', 'ชมรม')}: <span className="font-semibold text-ink-2">{a.club.name}</span>
                  {a.club.source_url && <> · <a href={a.club.source_url} target="_blank" rel="noreferrer" className="underline">{tx('listed by KBU OIA', 'ข้อมูลจากสำนักวิเทศสัมพันธ์ ม.เกษมบัณฑิต')}</a></>}
                </p>
              )}
            </div>
            <div className="border-t-[1.5px] border-dashed border-line p-5">
              {!isOrg && <div className="mb-4"><SignalList signals={signalsFor(a, prefs)} max={5} /></div>}
              <JoinState status={status} isOrg={isOrg} past={past} cancelled={a.status === 'cancelled'} full={left === 0} justSent={justSent} />
              <div className="mt-4 flex flex-col gap-2">
                {canRequest && <Button size="lg" onClick={() => setJoinOpen(true)}>{t('act.requestJoin')}</Button>}
                {inGroup && chatId && (
                  <Link to={`/app/chats/${chatId}`} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-brand px-6 font-semibold text-ink hover:bg-brand-light">
                    <MessagesSquare className="size-4" aria-hidden />{t('act.openChat')}
                  </Link>
                )}
                {!isOrg && (status === 'pending' || status === 'approved') && !past && (
                  <Button variant="ghost" onClick={leave}>{status === 'pending' ? t('act.withdraw') : t('act.leave')}</Button>
                )}
                {isOrg && a.status === 'published' && !past && (<>
                  <Link to={`/app/activity/${a.id}/edit`} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border-[1.5px] border-ink font-semibold hover:bg-sand">
                    <Pencil className="size-4" aria-hidden />{tx('Edit activity', 'แก้ไขกิจกรรม')}
                  </Link>
                  <Button variant="danger" onClick={() => setCancelOpen(true)}>{tx('Cancel activity', 'ยกเลิกกิจกรรม')}</Button>
                </>)}
              </div>
            </div>
          </div>
          {!isOrg && (
            <button type="button" onClick={() => setReportOpen(true)} className="mt-3 inline-flex min-h-10 items-center gap-1.5 px-1 text-sm text-ink-3 hover:text-ink">
              <Flag className="size-3.5" aria-hidden />{tx('Report this activity', 'รายงานกิจกรรมนี้')}
            </button>
          )}
        </aside>
      </div>

      {/* Phones: keep the primary action reachable without scrolling past the description */}
      {(canRequest || (inGroup && chatId)) && (
        <div className="fixed inset-x-0 bottom-[88px] z-20 mx-3 rounded-[18px] bg-paper/95 p-2 shadow-lift ring-1 ring-line backdrop-blur-sm lg:hidden">
          {canRequest ? (
            <Button size="lg" className="w-full" onClick={() => setJoinOpen(true)}>{t('act.requestJoin')}</Button>
          ) : (
            <Link to={`/app/chats/${chatId}`} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-brand font-semibold text-ink">
              <MessagesSquare className="size-4" aria-hidden />{t('act.openChat')}
            </Link>
          )}
        </div>
      )}

      <JoinDialog open={joinOpen} onClose={() => setJoinOpen(false)} activityId={a.id} title={a.title}
        onDone={() => { setJoinOpen(false); setJustSent(true); reload(true) }} />
      <CancelDialog open={cancelOpen} onClose={() => setCancelOpen(false)} activityId={a.id} onDone={() => { setCancelOpen(false); reload(true) }} />
      <ReportDialog open={reportOpen} onClose={() => setReportOpen(false)} targetType="activity" targetId={a.id} label={tx('activity', 'กิจกรรม')} />
      <BondMoment me={{ name: profile?.display_name ?? '', avatar: profile?.avatar_path ?? null }} other={bond} onClose={() => setBond(null)} />
    </article>
  )
}

type PersonRow = { id: string; display_name: string; avatar_path: string | null; member_type: 'student' | 'teacher' | 'staff'; identity_verified: boolean; faculty: string | null; academic_year: number | null; is_demo: boolean }

function Fact({ icon: Icon, label, children }: { icon: typeof Clock; label: string; children: React.ReactNode }) {
  return (
    <div className="relative pl-8">
      <dt className="text-[13px] font-semibold text-ink-3"><Icon className="absolute top-0.5 left-0 size-5 text-brand" aria-hidden />{label}</dt>
      <dd className="text-[15px]">{children}</dd>
    </div>
  )
}

function UniversityApproval({ status }: { status: string }) {
  const { t, tx } = useI18n()
  if (status === 'not_required') return null
  const tone = status === 'approved' ? 'solid' : status === 'pending' ? 'soft' : 'danger'
  return (
    <div className="mt-8 flex max-w-[68ch] gap-3 rounded-card border-[1.5px] border-line bg-paper p-4">
      <Landmark className="mt-0.5 size-5 shrink-0 text-ink-2" aria-hidden />
      <div>
        <Badge tone={tone}>{t(`act.uni.${status}` as never)}</Badge>
        <p className="mt-2 text-sm text-ink-2">{tx('University approval is the official status of the event itself, set by KBU moderators. It is separate from the organizer approving who can join.', 'การอนุมัติจากมหาวิทยาลัยคือสถานะทางการของกิจกรรม กำหนดโดยผู้ดูแลของ ม.เกษมบัณฑิต ซึ่งแยกจากการที่ผู้จัดอนุมัติผู้เข้าร่วม')}</p>
      </div>
    </div>
  )
}

function JoinState({ status, isOrg, past, cancelled, full, justSent }: { status?: string; isOrg: boolean; past: boolean; cancelled: boolean; full: boolean; justSent: boolean }) {
  const { t, tx } = useI18n()
  let text: string | null = null
  let tone = 'text-ink-2'
  if (isOrg) text = tx('You are organizing this activity.', 'คุณเป็นผู้จัดกิจกรรมนี้')
  else if (cancelled) { text = t('act.cancelled'); tone = 'text-danger' }
  else if (past) text = t('act.past')
  else if (status === 'approved') { text = t('act.approved'); tone = 'text-success font-semibold' }
  else if (status === 'pending') text = t('act.pending')
  else if (status === 'rejected' || status === 'removed') text = t('act.rejected')
  else if (full) { text = tx(`${t('act.full')}. Check back — places open when someone leaves.`, `${t('act.full')} ลองกลับมาดูอีกครั้ง — จะมีที่ว่างเมื่อมีคนออก`); tone = 'text-danger' }
  else text = tx('The organizer reviews each request. You will get a notification when they reply.', 'ผู้จัดจะพิจารณาทุกคำขอ คุณจะได้รับการแจ้งเตือนเมื่อผู้จัดตอบกลับ')
  return (
    <AnimatePresence mode="wait">
      <motion.p key={text} className={`flex items-start gap-2 text-[15px] ${tone}`}
        initial={justSent && status === 'pending' ? { opacity: 0, scale: 0.9, rotate: -2 } : { opacity: 0 }}
        animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 18 }}>
        {status === 'pending' ? <Clock className="mt-0.5 size-4 shrink-0" /> : status === 'approved' ? <Check className="mt-0.5 size-4 shrink-0" /> : <Info className="mt-0.5 size-4 shrink-0" />}
        {text}
      </motion.p>
    </AnimatePresence>
  )
}

function JoinDialog({ open, onClose, activityId, title, onDone }: { open: boolean; onClose: () => void; activityId: string; title: string; onDone: () => void }) {
  const toast = useToast()
  const { tx } = useI18n()
  const [message, setMessage] = useState('')
  const [buddy, setBuddy] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  async function submit() {
    setBusy(true); setError(null)
    const { error } = await supabase.rpc('request_to_join', { p_activity: activityId, p_message: message.trim() || undefined, p_looking_for_buddy: buddy })
    setBusy(false)
    if (error) return setError(errorMessage(error))
    toast('success', tx('Request sent. The organizer has been notified.', 'ส่งคำขอแล้ว ผู้จัดได้รับการแจ้งเตือนแล้ว'))
    setMessage(''); onDone()
  }
  return (
    <Dialog open={open} onClose={onClose} title={tx(`Ask to join ${title}`, `ขอเข้าร่วม ${title}`)}>
      <div className="flex flex-col gap-4">
        <Field label={tx('Say hi to the organizer (optional)', 'ทักทายผู้จัด (ไม่บังคับ)')} htmlFor="join-msg" hint={tx("A line about you helps — e.g. your level, or that you're coming alone.", 'เล่าเกี่ยวกับตัวคุณสักนิด เช่น ระดับฝีมือ หรือบอกว่ามาคนเดียว')}>
          <Textarea id="join-msg" autoFocus value={message} onChange={(e) => setMessage(e.target.value)} maxLength={280} />
        </Field>
        <label className="flex cursor-pointer items-start gap-3 rounded-[10px] border-[1.5px] border-line p-3 has-checked:border-brand has-checked:bg-peach-soft">
          <input type="checkbox" checked={buddy} onChange={(e) => setBuddy(e.target.checked)} className="mt-1 size-4 accent-brand" />
          <span><span className="font-semibold">{tx('Match me with someone to go with', 'หาเพื่อนไปด้วยกันให้ฉัน')}</span><br />
            <span className="text-sm text-ink-2">{tx('Others who ask to join can see your name and connect with you before the day.', 'คนอื่นที่ขอเข้าร่วมจะเห็นชื่อคุณและขอเป็นบัดดี้กับคุณได้ก่อนวันงาน')}</span></span>
        </label>
        {error && <ErrorNote message={error} />}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>{tx('Cancel', 'ยกเลิก')}</Button>
          <Button onClick={submit} busy={busy}>{tx('Send request', 'ส่งคำขอ')}</Button>
        </div>
      </div>
    </Dialog>
  )
}

function CancelDialog({ open, onClose, activityId, onDone }: { open: boolean; onClose: () => void; activityId: string; onDone: () => void }) {
  const toast = useToast()
  const { tx } = useI18n()
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  return (
    <Dialog open={open} onClose={onClose} title={tx('Cancel this activity?', 'ยกเลิกกิจกรรมนี้?')}>
      <div className="flex flex-col gap-4">
        <p className="text-ink-2">{tx('Everyone who joined or asked to join will be notified. The group chat becomes read-only. This cannot be undone.', 'ทุกคนที่เข้าร่วมหรือขอเข้าร่วมจะได้รับแจ้ง แชทกลุ่มจะอ่านได้อย่างเดียว และย้อนกลับไม่ได้')}</p>
        <Field label={tx('Reason (shared with participants)', 'เหตุผล (แจ้งให้ผู้เข้าร่วมทราบ)')} htmlFor="cancel-reason">
          <Textarea id="cancel-reason" autoFocus value={reason} onChange={(e) => setReason(e.target.value)} maxLength={280} />
        </Field>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>{tx('Keep it', 'ไม่ยกเลิก')}</Button>
          <Button variant="danger" busy={busy} onClick={async () => {
            setBusy(true)
            const { error } = await supabase.rpc('cancel_activity', { p_activity: activityId, p_reason: reason.trim() || undefined })
            setBusy(false)
            if (error) return toast('error', errorMessage(error))
            toast('success', tx('Activity cancelled. Participants were notified.', 'ยกเลิกกิจกรรมแล้ว แจ้งผู้เข้าร่วมเรียบร้อย'))
            onDone()
          }}>{tx('Cancel activity', 'ยกเลิกกิจกรรม')}</Button>
        </div>
      </div>
    </Dialog>
  )
}
