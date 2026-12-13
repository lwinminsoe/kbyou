import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { BadgeCheck, LogOut, ShieldCheck } from 'lucide-react'
import { AboutFields, ComfortFields, IcebreakerFields, InterestFields, draftErrors, saveDraft, type Draft } from '../components/ProfileEditors'
import { useToast } from '../components/toast'
import { Avatar, Badge, Button, ErrorNote, Field, Input, PageHeader, Spinner } from '../components/ui'
import { useAuth } from '../lib/auth'
import { must, useAsync } from '../lib/hooks'
import { useI18n, type Lang } from '../lib/i18n'
import { rovingKeyDown } from '../lib/a11y'
import { errorMessage, supabase } from '../lib/supabase'

export default function Profile() {
  const { session, profile, prefs, isModerator, refresh, signOut } = useAuth()
  const me = session!.user.id
  const { t, tx, lang, setLang } = useI18n()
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

  if (extra.error) return <ErrorNote message={extra.error} onRetry={extra.reload} />
  if (!d || !profile) return <Spinner />
  const set = (patch: Partial<Draft>) => setD((x) => ({ ...x!, ...patch }))
  const errors = draftErrors(d)

  async function save() {
    if (Object.keys(errors).length) return setError(tx('Fix the highlighted fields before saving.', 'แก้ไขช่องที่ไฮไลต์ก่อนบันทึก'))
    setBusy(true); setError(null)
    try {
      await saveDraft(me, d!)
      await refresh()
      toast('success', tx('Profile saved.', 'บันทึกโปรไฟล์แล้ว'))
    } catch (e) { setError(errorMessage(e)) } finally { setBusy(false) }
  }

  async function changeLang(l: Lang) {
    setLang(l)
    await supabase.from('profiles').update({ ui_language: l }).eq('id', me)
  }

  async function requestVerification() {
    const { error } = await supabase.rpc('request_organizer_verification', { p_title: orgTitle })
    if (error) return toast('error', errorMessage(error))
    toast('success', tx('Request sent to moderators.', 'ส่งคำขอถึงผู้ดูแลแล้ว'))
    extra.reload(true)
  }

  async function unblock(id: string) {
    const { error } = await supabase.from('blocks').delete().eq('blocker_id', me).eq('blocked_id', id)
    if (error) return toast('error', errorMessage(error))
    toast('success', tx('Unblocked.', 'เลิกบล็อกแล้ว'))
    extra.reload(true)
  }

  const org = extra.data?.org
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title={t('nav.profile')} sub={tx('How you show up on KBYOU, and what you share.', 'คุณปรากฏใน KBYOU อย่างไร และแบ่งปันอะไรบ้าง')} action={
        <div className="flex gap-2">
          {isModerator && <Link to="/app/moderation" className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-[1.5px] border-ink px-4 font-semibold hover:bg-sand"><ShieldCheck className="size-4" />{t('nav.moderation')}</Link>}
          <Button variant="ghost" onClick={async () => { await signOut(); navigate('/') }}><LogOut className="size-4" />{t('nav.signout')}</Button>
        </div>
      } />

      <div className="flex flex-col gap-14">
        <Section id="about" title={tx('About you', 'เกี่ยวกับคุณ')}><AboutFields d={d} set={set} errors={errors} userId={me} /></Section>
        <Section id="preferences" title={tx('Interests', 'ความสนใจ')}><InterestFields d={d} set={set} /></Section>
        <Section id="comfort" title={tx('Comfort preferences', 'สิ่งที่ทำให้คุณสบายใจ')}><ComfortFields d={d} set={set} /></Section>
        <Section id="privacy" title={tx('Icebreakers & privacy', 'เรื่องชวนคุยและความเป็นส่วนตัว')}><IcebreakerFields d={d} set={set} /></Section>

        <div className="sticky bottom-24 z-10 flex items-center gap-3 rounded-full bg-paper shadow-lift ring-1 ring-line p-2 pl-5 shadow-lift md:bottom-6">
          <span className="flex-1 text-sm text-ink-2">{tx('Changes save when you press Save.', 'การเปลี่ยนแปลงจะบันทึกเมื่อกดบันทึก')}</span>
          <Button onClick={save} busy={busy}>{busy ? t('common.saving') : t('common.save')}</Button>
        </div>
        {error && <ErrorNote message={error} />}

        <Section id="language" title={tx('Language', 'ภาษา')}>
          <div role="radiogroup" aria-label={tx('Interface language', 'ภาษาของแอป')} onKeyDown={rovingKeyDown} className="flex gap-2">
            {([['en', 'English'], ['th', 'ภาษาไทย']] as const).map(([code, label]) => (
              <button key={code} type="button" role="radio" aria-checked={lang === code} tabIndex={lang === code ? 0 : -1} onClick={() => changeLang(code)}
                className={`min-h-11 rounded-full border-[1.5px] px-5 font-semibold ${lang === code ? 'border-ink bg-ink text-paper' : 'border-line bg-paper text-ink-2 hover:border-ink-3'}`}>{label}</button>
            ))}
          </div>
          <p className="mt-2 text-sm text-ink-3">{tx('The whole interface is available in English and Thai. Activity descriptions and messages appear as people wrote them.', 'แอปทั้งหมดใช้ได้ทั้งภาษาอังกฤษและภาษาไทย รายละเอียดกิจกรรมและข้อความจะแสดงตามที่ผู้เขียนเขียนไว้')}</p>
        </Section>

        <Section id="organizer" title={tx('Organizer verification', 'การยืนยันผู้จัด')}>
          {org?.verified ? (
            <p className="flex items-center gap-2"><BadgeCheck className="size-5 text-brand" /><span>{tx('You are a verified organizer', 'คุณเป็นผู้จัดที่ยืนยันแล้ว')}{org.title ? ` — ${org.title}` : ''}</span></p>
          ) : (
            <div className="flex flex-col gap-3">
              <p className="text-ink-2">{tx('Verified organizers get a badge on their activities. A KBU moderator checks that you organize for a real club, office or group.', 'ผู้จัดที่ยืนยันแล้วจะมีเครื่องหมายบนกิจกรรม ผู้ดูแลจะตรวจสอบว่าคุณจัดกิจกรรมให้ชมรม หน่วยงาน หรือกลุ่มที่มีอยู่จริง')}</p>
              {org?.verification_requested_at && <Badge tone="soft" className="self-start">{tx('Request pending review', 'คำขอรอการตรวจสอบ')}</Badge>}
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                <div className="flex-1"><Field label={tx('Club, office or group you organize for', 'ชมรม หน่วยงาน หรือกลุ่มที่คุณจัดกิจกรรมให้')} htmlFor="org-title"><Input id="org-title" value={orgTitle} onChange={(e) => setOrgTitle(e.target.value)} maxLength={80} /></Field></div>
                <Button variant="secondary" onClick={requestVerification}>{org?.verification_requested_at ? tx('Update request', 'อัปเดตคำขอ') : tx('Request verification', 'ขอการยืนยัน')}</Button>
              </div>
            </div>
          )}
        </Section>

        <Section id="blocked" title={tx('Blocked people', 'คนที่บล็อก')}>
          {extra.data!.blocks.length === 0 ? <p className="text-ink-2">{tx("You haven't blocked anyone. Block someone from their buddy card; they won't be told.", 'คุณยังไม่ได้บล็อกใคร บล็อกได้จากการ์ดบัดดี้ และอีกฝ่ายจะไม่ได้รับแจ้ง')}</p> : (
            <ul className="flex flex-col divide-y divide-line rounded-card border-[1.5px] border-line bg-paper">
              {extra.data!.blocks.map((b) => (
                <li key={b.blocked_id} className="flex items-center gap-3 px-4 py-3">
                  <Avatar path={b.person.avatar_path} name={b.person.display_name} size={36} />
                  <span className="flex-1">{b.person.display_name}</span>
                  <Button size="sm" variant="ghost" onClick={() => unblock(b.blocked_id)}>{tx('Unblock', 'เลิกบล็อก')}</Button>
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
