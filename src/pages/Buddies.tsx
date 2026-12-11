import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, X, Clock, UserMinus, Flag, Ban, Sparkles, MoreHorizontal } from 'lucide-react'
import { BondMoment } from '../components/BondMoment'
import { ReportDialog } from '../components/ReportDialog'
import { useToast } from '../components/toast'
import { Avatar, Badge, Button, Empty, ErrorNote, PageHeader, Spinner } from '../components/ui'
import { useAuth } from '../lib/auth'
import type { PersonCard } from '../lib/domain'
import { must, useAsync } from '../lib/hooks'
import { languageName, useI18n } from '../lib/i18n'
import { errorMessage, supabase } from '../lib/supabase'

export default function Buddies() {
  const { session, profile } = useAuth()
  const me = session!.user.id
  const toast = useToast()
  const [bond, setBond] = useState<PersonCard | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [report, setReport] = useState<PersonCard | null>(null)

  const { data, error, loading, reload } = useAsync(async () => {
    const [reqs, matches, suggestions] = await Promise.all([
      supabase.from('buddy_requests').select('*, activity:activities(title)').eq('status', 'pending').or(`from_user.eq.${me},to_user.eq.${me}`).order('created_at', { ascending: false }),
      supabase.from('buddy_matches').select('*, activity:activities(title)').order('created_at', { ascending: false }),
      supabase.rpc('suggest_buddies', { p_limit: 12 }),
    ])
    const r = must(reqs) as unknown as { id: string; from_user: string; to_user: string; message: string | null; activity: { title: string } | null }[]
    const m = must(matches) as unknown as { user_a: string; user_b: string; created_at: string; activity: { title: string } | null }[]
    const ids = [...new Set([...r.map((x) => (x.from_user === me ? x.to_user : x.from_user)), ...m.map((x) => (x.user_a === me ? x.user_b : x.user_a))])]
    const cards = ids.length ? must(await supabase.rpc('people_cards', { p_ids: ids })) : []
    const byId = new Map(cards.map((c) => [c.id, c]))
    return {
      incoming: r.filter((x) => x.to_user === me).map((x) => ({ req: x, card: byId.get(x.from_user) })).filter((x) => x.card),
      outgoing: r.filter((x) => x.from_user === me).map((x) => ({ req: x, card: byId.get(x.to_user) })).filter((x) => x.card),
      buddies: m.map((x) => ({ match: x, card: byId.get(x.user_a === me ? x.user_b : x.user_a) })).filter((x) => x.card),
      suggestions: must(suggestions),
    }
  }, [me])

  async function act(key: string, fn: () => PromiseLike<{ data: unknown; error: unknown }>, onOk: (data: unknown) => void) {
    setBusy(key)
    const { data: res, error } = await fn()
    setBusy(null)
    if (error) return toast('error', errorMessage(error))
    onOk(res)
    reload(true)
  }

  const connect = (c: PersonCard) => act(c.id, () => supabase.rpc('send_buddy_request', { p_to: c.id }), (res) => {
    if ((res as { status: string }).status === 'matched') setBond(c)
    else toast('success', `Request sent to ${c.display_name}.`)
  })

  async function block(c: PersonCard) {
    const { error } = await supabase.from('blocks').insert({ blocker_id: me, blocked_id: c.id })
    if (error) return toast('error', errorMessage(error))
    toast('success', `${c.display_name} is blocked. They won't be suggested to you or be able to connect.`)
    reload(true)
  }

  return (
    <div>
      <PageHeader title="Buddies" sub="People who like what you like. Connect first, then pick an activity to go to together." />
      {loading && !data && <Spinner />}
      {error && <ErrorNote message={error} onRetry={reload} />}
      {data && (
        <div className="flex flex-col gap-14">
          {data.incoming.length > 0 && (
            <section aria-labelledby="incoming">
              <h2 id="incoming" className="mb-4 text-2xl font-bold">Want to connect with you <span className="text-ink-3 tabular">({data.incoming.length})</span></h2>
              <ul className="grid gap-4 md:grid-cols-2">
                <AnimatePresence initial={false}>
                  {data.incoming.map(({ req, card }) => (
                    <PersonTile key={req.id} c={card!} note={req.message ? `“${req.message}”` : req.activity ? `About ${req.activity.title}` : undefined}
                      onReport={() => setReport(card!)} onBlock={() => block(card!)}>
                      <Button size="sm" variant="ghost" disabled={!!busy} busy={busy === req.id + ':n'}
                        onClick={() => act(req.id + ':n', () => supabase.rpc('respond_buddy_request', { p_request: req.id, p_accept: false }), () => toast('success', 'Request declined. They are not told.'))}>
                        <X className="size-4" />Not now</Button>
                      <Button size="sm" variant="lime" disabled={!!busy} busy={busy === req.id}
                        onClick={() => act(req.id, () => supabase.rpc('respond_buddy_request', { p_request: req.id, p_accept: true }), () => setBond(card!))}>
                        <Check className="size-4" />Accept</Button>
                    </PersonTile>
                  ))}
                </AnimatePresence>
              </ul>
            </section>
          )}

          <section aria-labelledby="suggested">
            <h2 id="suggested" className="mb-1 text-2xl font-bold">Suggested for you</h2>
            <p className="mb-4 text-ink-2">Ranked by shared interests, languages and free time. We show exactly why.</p>
            {data.suggestions.length === 0 ? (
              <Empty title="No suggestions yet" body="Add more interests and languages in your profile, or join an activity — people you meet there show up here." />
            ) : (
              <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                <AnimatePresence initial={false}>
                  {data.suggestions.map((c) => (
                    <PersonTile key={c.id} c={c} onReport={() => setReport(c)} onBlock={() => block(c)}>
                      <Button size="sm" busy={busy === c.id} disabled={!!busy} onClick={() => connect(c)}>Connect</Button>
                    </PersonTile>
                  ))}
                </AnimatePresence>
              </ul>
            )}
          </section>

          <section aria-labelledby="mine">
            <h2 id="mine" className="mb-4 text-2xl font-bold">Your buddies <span className="text-ink-3 tabular">({data.buddies.length})</span></h2>
            {data.buddies.length === 0 ? (
              <Empty title="No buddies yet" body="When someone accepts your request — or you both ask each other — you'll see them here." />
            ) : (
              <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {data.buddies.map(({ match, card }) => (
                  <PersonTile key={card!.id} c={card!} note={match.activity ? `Met through ${match.activity.title}` : undefined}
                    onReport={() => setReport(card!)} onBlock={() => block(card!)}>
                    <Button size="sm" variant="ghost" onClick={() => act('rm' + card!.id, () => supabase.rpc('remove_buddy', { p_other: card!.id }), () => toast('success', 'Connection removed.'))}>
                      <UserMinus className="size-4" />Remove</Button>
                  </PersonTile>
                ))}
              </ul>
            )}
          </section>

          {data.outgoing.length > 0 && (
            <section aria-labelledby="sent">
              <h2 id="sent" className="mb-4 text-xl font-bold">Waiting for a reply</h2>
              <ul className="flex flex-col divide-y divide-line rounded-card border-[1.5px] border-line bg-paper">
                {data.outgoing.map(({ req, card }) => (
                  <li key={req.id} className="flex items-center gap-3 px-4 py-3">
                    <Avatar path={card!.avatar_path} name={card!.display_name} size={36} />
                    <span className="flex-1 font-medium">{card!.display_name}</span>
                    <span className="hidden items-center gap-1 text-sm text-ink-3 sm:flex"><Clock className="size-3.5" />Pending</span>
                    <Button size="sm" variant="ghost" onClick={() => act('c' + req.id, () => supabase.rpc('cancel_buddy_request', { p_request: req.id }), () => toast('success', 'Request withdrawn.'))}>Withdraw</Button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
      <BondMoment me={{ name: profile?.display_name ?? '', avatar: profile?.avatar_path ?? null }} other={bond} onClose={() => setBond(null)} />
      {report && <ReportDialog open onClose={() => setReport(null)} targetType="user" targetId={report.id} label={report.display_name} />}
    </div>
  )
}

function PersonTile({ c, note, children, onReport, onBlock }: { c: PersonCard; note?: string; children: React.ReactNode; onReport: () => void; onBlock: () => void }) {
  const { t, lang } = useI18n()
  const [menu, setMenu] = useState(false)
  const reasons: string[] = [
    ...c.shared_categories.map((x) => t(`cat.${x}` as never)),
    ...c.shared_languages.map((x) => `Speaks ${languageName(x, lang)}`),
    ...c.shared_availability.map((x) => `Free ${t(`avail.${x}` as never).toLowerCase()}`),
    ...(c.same_faculty && c.faculty ? [`Also in ${c.faculty}`] : []),
    ...(c.shared_activities > 0 ? [`${c.shared_activities} ${c.shared_activities === 1 ? 'activity' : 'activities'} together`] : []),
  ]
  return (
    <motion.li layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }}
      className="relative flex flex-col gap-4 rounded-card border-[1.5px] border-ink bg-paper p-5">
      <div className="flex items-start gap-3">
        <Avatar path={c.avatar_path} name={c.display_name} size={52} />
        <div className="min-w-0 flex-1">
          <p className="text-lg leading-tight font-bold">{c.display_name}</p>
          <p className="text-[13px] text-ink-3">
            {t(`member.${c.member_type}`)}{c.faculty ? ` · ${c.faculty}` : ''}{c.academic_year ? ` · Year ${c.academic_year}` : ''}
          </p>
          {c.is_demo && <Badge tone="demo" className="mt-1">Demo profile</Badge>}
        </div>
        <div className="relative">
          <button type="button" aria-label={`More options for ${c.display_name}`} aria-expanded={menu} onClick={() => setMenu(!menu)}
            className="-mt-1 -mr-2 flex size-10 items-center justify-center rounded-full text-ink-3 hover:bg-sand hover:text-ink"><MoreHorizontal className="size-5" /></button>
          {menu && (
            <div className="absolute top-10 right-0 z-10 w-44 rounded-[10px] border-[1.5px] border-ink bg-paper py-1 shadow-lift" onMouseLeave={() => setMenu(false)}>
              <button type="button" onClick={() => { setMenu(false); onReport() }} className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm hover:bg-sand"><Flag className="size-4" />Report</button>
              <button type="button" onClick={() => { setMenu(false); onBlock() }} className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm text-danger hover:bg-sand"><Ban className="size-4" />Block</button>
            </div>
          )}
        </div>
      </div>
      {c.bio && <p className="line-clamp-3 text-[15px] text-ink-2">{c.bio}</p>}
      {note && <p className="text-[15px] text-ink">{note}</p>}
      {reasons.length > 0 && (
        <div>
          <p className="mb-1.5 flex items-center gap-1 text-[13px] font-semibold text-violet-deep"><Sparkles className="size-3.5" aria-hidden />In common</p>
          <ul className="flex flex-wrap gap-1.5">
            {reasons.slice(0, 6).map((r) => <li key={r}><Badge tone="lime">{r}</Badge></li>)}
          </ul>
        </div>
      )}
      {(c.mbti || c.zodiac) && (
        <p className="text-[13px] text-ink-3">Icebreaker: {[c.mbti, c.zodiac && c.zodiac[0].toUpperCase() + c.zodiac.slice(1)].filter(Boolean).join(' · ')}</p>
      )}
      <div className="mt-auto flex justify-end gap-2">{children}</div>
    </motion.li>
  )
}
