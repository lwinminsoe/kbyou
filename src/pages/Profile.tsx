import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { BadgeCheck, LogOut, ShieldCheck } from 'lucide-react'
import { AboutFields, ComfortFields, IcebreakerFields, InterestFields, draftErrors, saveDraft, type Draft } from '../components/ProfileEditors'
import { useToast } from '../components/toast'
import { Avatar, Badge, Button, ErrorNote, Field, Input, PageHeader, Spinner } from '../components/ui'
import { useAuth } from '../lib/auth'
import { must, useAsync } from '../lib/hooks'
import { useI18n, type Lang } from '../lib/i18n'
import { errorMessage, supabase } from '../lib/supabase'

export default function Profile() {
  const { session, profile, prefs, isModerator, refresh, signOut } = useAuth()
  const me = session!.user.id
  const { t, lang, setLang } = useI18n()
  const toast = useToast()
  const navigate = useNavigate()
  const [d, setD] = useState<Draft | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [orgTitle, setOrgTitle] = useState('')

  const extra = useAsync(async () => {
    const [ident, blocks, org] = await Promise.all([
      supabase.from('private_identity').select('student_id').eq('user_id', me).maybeSingle(),
      supabase.from('blocks').select('blocked_id, person:profiles!blocks_blocked_id_fkey(display_name, avatar_path)').eq('blocker_id', me),
      supabase.from('organizers').select('*').eq('user_id', me).maybeSingle(),
    ])
    return {
      studentId: must(ident)?.student_id ?? '',
      blocks: must(blocks) as unknown as { blocked_id: string; person: { display_name: string; avatar_path: string | null } }[],
      org: must(org),
    }
  }, [me])

  useEffect(() => {
    if (!profile || !prefs || !extra.data || d) return
    setD({
      display_name: profile.display_name, member_type: profile.member_type, student_id: extra.data.studentId,
      faculty: profile.faculty ?? '', major: profile.major ?? '', academic_year: profile.academic_year ? String(profile.academic_year) : '',
      bio: profile.bio ?? '', avatar_path: profile.avatar_path, categories: prefs.categories, languages: prefs.languages,
      group_size: prefs.group_size, availability: prefs.availability, beginner_friendly_only: prefs.beginner_friendly_only,
      mbti: prefs.mbti ?? '', zodiac: prefs.zodiac ?? '', share_mbti: prefs.share_mbti, share_zodiac: prefs.share_zodiac, discoverable: prefs.discoverable,
    })
    setOrgTitle(extra.data.org?.title ?? '')
  }, [profile, prefs, extra.data, d])

  useEffect(() => {
    if (d && window.location.hash) document.querySelector(window.location.hash)?.scrollIntoView()
  }, [d])

  if (!d || !profile) return extra.error ? <ErrorNote message={extra.error} onRetry={extra.reload} /> : <Spinner />
  const set = (patch: Partial<Draft>) => setD((x) => ({ ...x!, ...patch }))
  const errors = draftErrors(d)

  async function save() {
    if (Object.keys(errors).length) return setError('Fix the highlighted fields before saving.')
    setBusy(true); setError(null)
    try {
      await saveDraft(me, d!)
      await refresh()
      toast('success', 'Profile saved.')
    } catch (e) { setError(errorMessage(e)) } finally { setBusy(false) }
  }

  async function changeLang(l: Lang) {
    setLang(l)
    await supabase.from('profiles').update({ ui_language: l }).eq('id', me)
  }

  async function requestVerification() {
    const { error } = await supabase.rpc('request_organizer_verification', { p_title: orgTitle })
    if (error) return toast('error', errorMessage(error))
    toast('success', 'Request sent to moderators.')
    extra.reload(true)
  }

  async function unblock(id: string) {
    const { error } = await supabase.from('blocks').delete().eq('blocker_id', me).eq('blocked_id', id)
    if (error) return toast('error', errorMessage(error))
    toast('success', 'Unblocked.')
    extra.reload(true)
  }

  const org = extra.data?.org
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title={t('nav.profile')} sub="How you show up on KBYOU, and what you share." action={
        <div className="flex gap-2">
          {isModerator && <Link to="/app/moderation" className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-[1.5px] border-ink px-4 font-semibold hover:bg-sand"><ShieldCheck className="size-4" />{t('nav.moderation')}</Link>}
          <Button variant="ghost" onClick={async () => { await signOut(); navigate('/') }}><LogOut className="size-4" />{t('nav.signout')}</Button>
        </div>
      } />

      <div className="flex flex-col gap-14">
        <Section id="about" title="About you"><AboutFields d={d} set={set} errors={errors} userId={me} /></Section>
        <Section id="preferences" title="Interests"><InterestFields d={d} set={set} /></Section>
        <Section id="comfort" title="Comfort preferences"><ComfortFields d={d} set={set} /></Section>
        <Section id="privacy" title="Icebreakers & privacy"><IcebreakerFields d={d} set={set} /></Section>

        <div className="sticky bottom-20 z-10 flex items-center gap-3 rounded-full border-[1.5px] border-ink bg-paper p-2 pl-5 shadow-lift md:bottom-6">
          <span className="flex-1 text-sm text-ink-2">Changes save when you press Save.</span>
          <Button onClick={save} busy={busy}>{busy ? t('common.saving') : t('common.save')}</Button>
        </div>
        {error && <ErrorNote message={error} />}

        <Section id="language" title="Language">
          <div role="radiogroup" aria-label="Interface language" className="flex gap-2">
            {([['en', 'English'], ['th', 'ภาษาไทย']] as const).map(([code, label]) => (
              <button key={code} role="radio" aria-checked={lang === code} onClick={() => changeLang(code)}
                className={`min-h-11 rounded-full border-[1.5px] px-5 font-semibold ${lang === code ? 'border-ink bg-ink text-paper' : 'border-line bg-paper text-ink-2 hover:border-ink-3'}`}>{label}</button>
            ))}
          </div>
          <p className="mt-2 text-sm text-ink-3">Navigation, categories, statuses and notifications are translated. Activity descriptions appear as their organizer wrote them.</p>
        </Section>

        <Section id="organizer" title="Organizer verification">
          {org?.verified ? (
            <p className="flex items-center gap-2"><BadgeCheck className="size-5 text-violet" /><span>You are a verified organizer{org.title ? ` — ${org.title}` : ''}.</span></p>
          ) : (
            <div className="flex flex-col gap-3">
              <p className="text-ink-2">Verified organizers get a badge on their activities. A KBU moderator checks that you organize for a real club, office or group.</p>
              {org?.verification_requested_at && <Badge tone="sky" className="self-start">Request pending review</Badge>}
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                <div className="flex-1"><Field label="Club, office or group you organize for" htmlFor="org-title"><Input id="org-title" value={orgTitle} onChange={(e) => setOrgTitle(e.target.value)} maxLength={80} /></Field></div>
                <Button variant="secondary" onClick={requestVerification}>{org?.verification_requested_at ? 'Update request' : 'Request verification'}</Button>
              </div>
            </div>
          )}
        </Section>

        <Section id="blocked" title="Blocked people">
          {extra.data!.blocks.length === 0 ? <p className="text-ink-2">You haven't blocked anyone. Block someone from their buddy card; they won't be told.</p> : (
            <ul className="flex flex-col divide-y divide-line rounded-card border-[1.5px] border-line bg-paper">
              {extra.data!.blocks.map((b) => (
                <li key={b.blocked_id} className="flex items-center gap-3 px-4 py-3">
                  <Avatar path={b.person.avatar_path} name={b.person.display_name} size={36} />
                  <span className="flex-1">{b.person.display_name}</span>
                  <Button size="sm" variant="ghost" onClick={() => unblock(b.blocked_id)}>Unblock</Button>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
    </div>
  )
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-24">
      <h2 id={`${id}-h`} className="mb-5 border-b border-line pb-3 text-2xl font-bold">{title}</h2>
      {children}
    </section>
  )
}
