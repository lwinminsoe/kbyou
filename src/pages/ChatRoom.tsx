import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { clsx } from 'clsx'
import { ArrowLeft, Paperclip, SendHorizontal, Users, RotateCw, Flag, Info, Loader2 } from 'lucide-react'
import { AttachmentView, type Attachment } from '../components/Attachment'
import { ReportDialog } from '../components/ReportDialog'
import { useToast } from '../components/toast'
import { Avatar, Badge, ErrorNote, Spinner } from '../components/ui'
import { useAuth } from '../lib/auth'
import type { Message } from '../lib/domain'
import { clockTime, longDate } from '../lib/format'
import { must, useAsync } from '../lib/hooks'
import { useI18n } from '../lib/i18n'
import { trapTab } from '../lib/a11y'
import { errorMessage, supabase } from '../lib/supabase'

type Msg = Message & { message_attachments?: Attachment[] }
type Pending = { tempId: string; body: string; state: 'sending' | 'failed'; error?: string }
type Member = { user_id: string; role: string; person: { id: string; display_name: string; avatar_path: string | null; is_demo: boolean } }

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf', 'video/mp4', 'video/webm']
const MAX_BYTES = 20 * 1024 * 1024

export default function ChatRoom() {
  const { groupId = '' } = useParams()
  const { session } = useAuth()
  const me = session!.user.id
  const { lang, tx } = useI18n()
  const toast = useToast()
  const [messages, setMessages] = useState<Msg[]>([])
  const [pending, setPending] = useState<Pending[]>([])
  const [text, setText] = useState('')
  const [showInfo, setShowInfo] = useState(false)
  const [live, setLive] = useState<'connecting' | 'live' | 'polling'>('connecting')
  const [uploading, setUploading] = useState(false)
  const [reportMsg, setReportMsg] = useState<number | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const infoButtonRef = useRef<HTMLButtonElement>(null)
  const closeInfoRef = useRef<HTMLButtonElement>(null)
  // Focus returns after the panel is gone: while it is open on a phone the button sits in an inert region.
  const restoreFocus = useRef(false)
  const closeInfo = () => { restoreFocus.current = true; setShowInfo(false) }
  useEffect(() => { if (!showInfo && restoreFocus.current) { restoreFocus.current = false; infoButtonRef.current?.focus() } }, [showInfo])
  // On phones the panel covers the whole screen, so it behaves as a modal dialog and the chat behind it is inert.
  const [wide, setWide] = useState(() => typeof matchMedia === 'undefined' || matchMedia('(min-width: 768px)').matches)
  useEffect(() => {
    const mq = matchMedia('(min-width: 768px)')
    const on = () => setWide(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  const overlay = showInfo && !wide
  // Opening the panel moves focus into it (on phones it covers the whole screen).
  useEffect(() => { if (showInfo) closeInfoRef.current?.focus() }, [showInfo])

  const meta = useAsync(async () => {
    const g = must(await supabase.from('chat_groups').select('id, activity:activities(id, title, status, starts_at, is_demo)').eq('id', groupId).maybeSingle())
    if (!g) return null
    const members = must(await supabase.from('chat_members')
      .select('user_id, role, person:profiles!chat_members_user_id_fkey(id, display_name, avatar_path, is_demo)').eq('group_id', groupId)) as unknown as Member[]
    return { group: g as unknown as { id: string; activity: { id: string; title: string; status: string; starts_at: string; is_demo: boolean } }, members }
  }, [groupId])

  const people = useMemo(() => new Map((meta.data?.members ?? []).map((m) => [m.user_id, m.person])), [meta.data])

  // Reloads can overlap (moderation, reconnect, polling). Only the latest one is applied, and messages that
  // arrived while it was in flight are kept: ids only grow, so anything newer than the request is a new message.
  const loadSeq = useRef(0)
  const newestId = useRef(0)
  useEffect(() => { newestId.current = messages.at(-1)?.id ?? 0 }, [messages])
  const loadMessages = useCallback(async () => {
    const seq = ++loadSeq.current
    const floor = newestId.current
    const { data, error } = await supabase.from('messages').select('*, message_attachments(*)').eq('group_id', groupId)
      .order('created_at', { ascending: false }).limit(150)
    if (error || !data || seq !== loadSeq.current) return error
    const snapshot = (data as Msg[]).reverse()
    const keepAfter = Math.max(floor, snapshot.at(-1)?.id ?? 0)
    setMessages((xs) => [...snapshot, ...xs.filter((x) => x.id > keepAfter)])
    return null
  }, [groupId])

  useEffect(() => { loadMessages(); supabase.rpc('mark_chat_read', { p_group: groupId }) }, [groupId, loadMessages])

  // Realtime with a polling fallback if the socket cannot subscribe.
  useEffect(() => {
    let poll: ReturnType<typeof setInterval> | null = null
    let subscribedBefore = false
    let disposed = false // removeChannel reports CLOSED after cleanup; don't start polling for a chat we left
    const ch = supabase.channel(`chat-${groupId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `group_id=eq.${groupId}` }, async (payload) => {
        const m = payload.new as Msg
        if (m.has_attachment) {
          const { data } = await supabase.from('message_attachments').select('*').eq('message_id', m.id)
          m.message_attachments = (data ?? []) as Attachment[]
        }
        setMessages((xs) => (xs.some((x) => x.id === m.id) ? xs : [...xs, m]))
        supabase.rpc('mark_chat_read', { p_group: groupId })
      })
      // A moderator hid or restored a message (mod_hide_message stamps the group). Reload: RLS decides what is still visible.
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'chat_groups', filter: `id=eq.${groupId}` }, () => { loadMessages() })
      .subscribe((status) => {
        if (disposed) return
        if (status === 'SUBSCRIBED') {
          setLive('live')
          if (poll) { clearInterval(poll); poll = null }
          // Back after a dropped connection: catch up on anything missed, including moderation.
          if (subscribedBefore) loadMessages()
          subscribedBefore = true
        }
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          setLive('polling')
          if (!poll) poll = setInterval(loadMessages, 5000)
        }
      })
    return () => { disposed = true; supabase.removeChannel(ch); if (poll) clearInterval(poll) }
  }, [groupId, loadMessages])

  const lastId = messages.at(-1)?.id
  useLayoutEffect(() => {
    const el = listRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [lastId, pending.length]) // a new last message, not a hidden one further up

  async function sendText(body: string, tempId: string = crypto.randomUUID()) {
    setPending((p) => [...p.filter((x) => x.tempId !== tempId), { tempId, body, state: 'sending' }])
    const { data, error } = await supabase.from('messages').insert({ group_id: groupId, sender_id: me, body }).select('*').single()
    if (error) {
      setPending((p) => p.map((x) => (x.tempId === tempId ? { ...x, state: 'failed', error: errorMessage(error) } : x)))
      return
    }
    setPending((p) => p.filter((x) => x.tempId !== tempId))
    setMessages((xs) => (xs.some((x) => x.id === data.id) ? xs : [...xs, data as Msg]))
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    const body = text.trim()
    if (!body) return
    setText('')
    sendText(body)
  }

  async function attach(file: File) {
    if (!ALLOWED.includes(file.type)) return toast('error', tx('Send images (JPG, PNG, WebP, GIF), PDFs or MP4/WebM videos.', 'ส่งได้เฉพาะรูป (JPG, PNG, WebP, GIF), PDF หรือวิดีโอ MP4/WebM'))
    if (file.size > MAX_BYTES) return toast('error', tx('Files must be 20 MB or smaller.', 'ไฟล์ต้องมีขนาดไม่เกิน 20 MB'))
    setUploading(true)
    const safe = file.name.replace(/[^\w.-]+/g, '_').slice(-80)
    const path = `${groupId}/${me}/${crypto.randomUUID()}-${safe}`
    const up = await supabase.storage.from('chat-attachments').upload(path, file, { contentType: file.type })
    if (up.error) { setUploading(false); return toast('error', errorMessage(up.error)) }
    const { error } = await supabase.rpc('send_attachment', { p_group: groupId, p_path: path, p_name: file.name, p_mime: file.type, p_size: file.size })
    setUploading(false)
    if (error) return toast('error', errorMessage(error))
    loadMessages()
  }

  if (meta.loading && !meta.data) return <Spinner />
  if (meta.error) return <ErrorNote message={meta.error} onRetry={meta.reload} />
  if (!meta.data) return (
    <div className="py-16">
      <h1 className="text-3xl font-bold">{tx("You're not in this group", 'คุณไม่ได้อยู่ในกลุ่มนี้')}</h1>
      <p className="mt-2 text-ink-2">{tx('Group chats are only for the organizer and approved participants.', 'แชทกลุ่มสำหรับผู้จัดและผู้เข้าร่วมที่ได้รับอนุมัติเท่านั้น')}</p>
      <Link to="/app/chats" className="mt-4 inline-block font-semibold text-brand-deep underline">{tx('Back to chats', 'กลับไปหน้าแชท')}</Link>
    </div>
  )

  const { group, members } = meta.data
  const readOnly = group.activity.status === 'cancelled'

  return (
    <div className="-mx-4 -mt-6 flex h-[calc(100dvh-4rem-5.75rem)] flex-col md:mx-0 md:-mt-10 md:h-[calc(100dvh-4rem)] md:py-6">
      <div className="flex min-h-0 flex-1 overflow-hidden md:rounded-card md:bg-paper md:ring-1 md:ring-line">
        <section className="flex min-w-0 flex-1 flex-col" aria-label={tx('Messages', 'ข้อความ')} inert={overlay}>
          <header className="flex items-center gap-3 border-b border-line bg-paper px-4 py-3">
            <Link to="/app/chats" aria-label={tx('Back to chats', 'กลับไปหน้าแชท')} className="flex size-10 items-center justify-center rounded-full hover:bg-sand md:hidden"><ArrowLeft className="size-5" /></Link>
            <div className="min-w-0 flex-1">
              <Link to={`/app/activity/${group.activity.id}`} className="block truncate font-bold hover:underline">{group.activity.title}</Link>
              <p className="flex items-center gap-1.5 text-[13px] text-ink-3">
                {tx(`${members.length} members`, `สมาชิก ${members.length} คน`)} ·
                <span className={clsx('inline-block size-2 rounded-full', live === 'live' ? 'bg-success' : live === 'polling' ? 'bg-peach' : 'bg-line')} aria-hidden />
                {live === 'live' ? tx('Live', 'ออนไลน์') : live === 'polling' ? tx('Refreshing every 5s', 'รีเฟรชทุก 5 วินาที') : tx('Connecting…', 'กำลังเชื่อมต่อ…')}
              </p>
            </div>
            <button type="button" ref={infoButtonRef} onClick={() => setShowInfo(!showInfo)} aria-expanded={showInfo} aria-controls="group-info" aria-label={tx('Group info', 'ข้อมูลกลุ่ม')}
              className="flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-ink-2 hover:bg-sand hover:text-ink">
              <Users className="size-4" aria-hidden /><span className="hidden sm:inline" aria-hidden>{tx('Group info', 'ข้อมูลกลุ่ม')}</span>
            </button>
          </header>

          <div ref={listRef} className="flex-1 overflow-y-auto bg-ivory px-4 py-5" aria-live="polite" aria-relevant="additions">
            {group.activity.is_demo && <p className="mb-4 text-center"><Badge tone="demo">{tx('Demo group — synthetic conversation', 'กลุ่มตัวอย่าง — บทสนทนาสมมติ')}</Badge></p>}
            {messages.length === 0 && pending.length === 0 && (
              <div className="mx-auto mt-10 max-w-sm text-center text-ink-2">
                <p className="font-display text-2xl font-bold text-ink">{tx('Say hi first', 'ทักทายก่อนเลย')}</p>
                <p className="mt-2">{tx('Introduce yourself, ask what to bring, or suggest meeting a few minutes early.', 'แนะนำตัว ถามว่าต้องเตรียมอะไร หรือชวนเจอกันก่อนเวลาสักหน่อย')}</p>
              </div>
            )}
            <ol className="flex flex-col gap-1.5">
              <AnimatePresence initial={false}>
                {messages.map((m, i) => {
                  const mine = m.sender_id === me
                  const sender = people.get(m.sender_id)
                  const day = longDate(m.created_at, lang)
                  const showDay = i === 0 || day !== longDate(messages[i - 1].created_at, lang)
                  const grouped = i > 0 && messages[i - 1].sender_id === m.sender_id && !showDay
                  return (
                    <motion.li key={m.id} layout="position" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }}>
                      {showDay && <p className="my-4 text-center text-[12px] font-semibold text-ink-3">{day}</p>}
                      <div className={clsx('group flex items-end gap-2', mine && 'flex-row-reverse', !grouped && 'mt-2')}>
                        {!mine && (grouped ? <span className="w-8 shrink-0" /> : <Avatar path={sender?.avatar_path} name={sender?.display_name ?? '?'} size={32} />)}
                        <div className={clsx('flex max-w-[78%] flex-col', mine && 'items-end')}>
                          {!mine && !grouped && <span className="mb-0.5 ml-1 text-[12px] font-semibold text-ink-2">{sender?.display_name ?? tx('Former member', 'อดีตสมาชิก')}</span>}
                          <div className={clsx('rounded-[18px] px-3.5 py-2 text-[15px] leading-snug break-words whitespace-pre-wrap',
                            mine ? 'rounded-br-md bg-ink text-paper' : 'rounded-bl-md border border-line bg-paper text-ink')}>
                            {m.message_attachments?.map((a) => <AttachmentView key={a.id} a={a} />)}
                            {m.body}
                          </div>
                          <span className="mt-0.5 flex items-center gap-2 px-1 text-[11px] text-ink-3">
                            <time dateTime={m.created_at}>{clockTime(m.created_at, lang)}</time>
                            {!mine && (
                              <button type="button" onClick={() => setReportMsg(m.id)} aria-label={tx(`Report message from ${sender?.display_name ?? 'former member'}`, `รายงานข้อความจาก ${sender?.display_name ?? 'อดีตสมาชิก'}`)}
                                className="-my-1.5 inline-flex size-7 items-center justify-center rounded-full text-ink-3 hover:bg-sand hover:text-danger">
                                <Flag className="size-3.5" aria-hidden />
                              </button>
                            )}
                          </span>
                        </div>
                      </div>
                    </motion.li>
                  )
                })}
                {pending.map((p) => (
                  <motion.li key={p.tempId} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-2 flex flex-col items-end">
                    <div className={clsx('max-w-[78%] rounded-[18px] rounded-br-md px-3.5 py-2 text-[15px] whitespace-pre-wrap',
                      p.state === 'failed' ? 'border-[1.5px] border-danger bg-paper text-ink' : 'bg-ink/60 text-paper')}>{p.body}</div>
                    {p.state === 'sending' ? (
                      <span className="mt-0.5 flex items-center gap-1 px-1 text-[11px] text-ink-3"><Loader2 className="size-3 animate-spin" />{tx('Sending…', 'กำลังส่ง…')}</span>
                    ) : (
                      <span className="mt-1 flex items-center gap-2 px-1 text-[12px] text-danger" role="alert">
                        {tx('Not sent', 'ส่งไม่สำเร็จ')}: {p.error}
                        <button type="button" onClick={() => sendText(p.body, p.tempId)} className="inline-flex items-center gap-1 font-semibold underline"><RotateCw className="size-3" />{tx('Retry', 'ลองใหม่')}</button>
                        <button type="button" onClick={() => setPending((x) => x.filter((y) => y.tempId !== p.tempId))} className="font-semibold text-ink-3 underline">{tx('Discard', 'ทิ้ง')}</button>
                      </span>
                    )}
                  </motion.li>
                ))}
              </AnimatePresence>
            </ol>
          </div>

          {readOnly ? (
            <p className="flex items-center gap-2 border-t border-line bg-paper px-4 py-4 text-sm text-ink-2"><Info className="size-4" />{tx('This activity was cancelled. The chat is read-only.', 'กิจกรรมนี้ถูกยกเลิก แชทอ่านได้อย่างเดียว')}</p>
          ) : (
            <form onSubmit={submit} className="flex items-end gap-2 border-t border-line bg-paper px-3 py-3">
              <label className={clsx('flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-2 hover:bg-sand hover:text-ink has-focus-visible:outline-2 has-focus-visible:outline-brand-deep', uploading && 'pointer-events-none opacity-50')}>
                {uploading ? <Loader2 className="size-5 animate-spin" /> : <Paperclip className="size-5" />}
                <span className="sr-only">{tx('Attach a file', 'แนบไฟล์')}</span>
                <input type="file" className="sr-only" accept={ALLOWED.join(',')} disabled={uploading}
                  onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) attach(f) }} />
              </label>
              <label htmlFor="composer" className="sr-only">{tx('Message', 'ข้อความ')}</label>
              <textarea id="composer" value={text} onChange={(e) => setText(e.target.value)} rows={1} maxLength={2000}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(e) } }}
                placeholder={tx('Write a message…', 'พิมพ์ข้อความ…')}
                className="max-h-36 min-h-11 flex-1 resize-none rounded-[22px] border-[1.5px] border-line bg-ivory px-4 py-2.5 text-[15px] placeholder:text-ink-3 focus:border-brand focus:outline-none" />
              <motion.button whileTap={{ scale: 0.9 }} type="submit" disabled={!text.trim()} aria-label={tx('Send', 'ส่ง')}
                className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand text-ink transition-opacity disabled:opacity-40">
                <SendHorizontal className="size-5" />
              </motion.button>
            </form>
          )}
        </section>

        {showInfo && (
          <aside id="group-info" aria-label={tx('Group info', 'ข้อมูลกลุ่ม')} role={overlay ? 'dialog' : undefined} aria-modal={overlay || undefined} onKeyDown={(e) => { if (e.key === 'Escape') closeInfo(); else if (overlay) trapTab(e) }} className="fixed inset-0 z-40 overflow-y-auto bg-paper p-5 md:static md:z-auto md:w-72 md:border-l md:border-line">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">{tx('Group info', 'ข้อมูลกลุ่ม')}</h2>
              <button type="button" ref={closeInfoRef} onClick={closeInfo} className="min-h-11 rounded-full px-4 text-sm font-semibold hover:bg-sand">{tx('Close', 'ปิด')}</button>
            </div>
            <p className="mt-3 text-sm text-ink-2">{longDate(group.activity.starts_at, lang)}</p>
            <Link to={`/app/activity/${group.activity.id}`} className="mt-1 inline-block text-sm font-semibold text-brand-deep underline">{tx('View activity', 'ดูกิจกรรม')}</Link>
            <h3 className="mt-6 mb-2 text-sm font-semibold text-ink-3">{tx('Members', 'สมาชิก')} ({members.length})</h3>
            <ul className="flex flex-col gap-2.5">
              {members.map((m) => (
                <li key={m.user_id} className="flex items-center gap-2.5">
                  <Avatar path={m.person.avatar_path} name={m.person.display_name} size={32} />
                  <span className="flex-1 truncate text-[15px]">{m.person.display_name}{m.user_id === me ? tx(' (you)', ' (คุณ)') : ''}</span>
                  {m.role === 'organizer' && <Badge tone="ink">{tx('Organizer', 'ผู้จัด')}</Badge>}
                </li>
              ))}
            </ul>
            <p className="mt-6 text-[13px] text-ink-3">{tx('Only the organizer and approved participants can read this chat. Files are private to members.', 'เฉพาะผู้จัดและผู้เข้าร่วมที่ได้รับอนุมัติเท่านั้นที่อ่านแชทนี้ได้ ไฟล์เห็นเฉพาะสมาชิก')}</p>
          </aside>
        )}
      </div>
      {reportMsg !== null && <ReportDialog open onClose={() => setReportMsg(null)} targetType="message" targetId={String(reportMsg)} label={tx('message', 'ข้อความ')} />}
    </div>
  )
}
