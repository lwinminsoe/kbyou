import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { AboutFields, ComfortFields, IcebreakerFields, InterestFields, draftErrors, saveDraft, type Draft } from '../components/ProfileEditors'
import { Button, ErrorNote, Spinner, Wordmark } from '../components/ui'
import { useAuth } from '../lib/auth'
import { useI18n } from '../lib/i18n'
import { errorMessage, supabase } from '../lib/supabase'

const STEPS = [
  { key: 'about', title: ['First, you', 'เริ่มจากตัวคุณ'], sub: ['This is what people see when you ask to join or connect.', 'นี่คือสิ่งที่คนอื่นเห็นเมื่อคุณขอเข้าร่วมหรือขอเป็นบัดดี้'] },
  { key: 'interests', title: ['What are you into?', 'คุณสนใจอะไร?'], sub: ['Pick as many as you like. This shapes what we suggest first.', 'เลือกได้หลายอย่าง เราจะใช้แนะนำกิจกรรมให้คุณ'] },
  { key: 'comfort', title: ['What makes it easier to go?', 'อะไรทำให้คุณกล้าไปมากขึ้น?'], sub: ['Language, group size and timing — the things that decide whether you actually show up.', 'ภาษา ขนาดกลุ่ม และเวลา — สิ่งที่ตัดสินว่าคุณจะไปจริงหรือไม่'] },
  { key: 'icebreakers', title: ['Optional icebreakers', 'เรื่องชวนคุย (ไม่บังคับ)'], sub: ['Skip this if it is not your thing.', 'ข้ามได้ถ้าไม่สนใจ'] },
] as const

export default function Onboarding() {
  const { session, profile, prefs, refresh } = useAuth()
  const { t, tx } = useI18n()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [dir, setDir] = useState(1)
  const [d, setD] = useState<Draft | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!profile || !prefs || d) return
    supabase.from('private_identity').select('student_id').eq('user_id', profile.id).maybeSingle().then(({ data }) => {
      setD({
        display_name: profile.display_name, member_type: profile.member_type, student_id: data?.student_id ?? '',
        faculty: profile.faculty ?? '', major: profile.major ?? '', academic_year: profile.academic_year ? String(profile.academic_year) : '',
        bio: profile.bio ?? '', avatar_path: profile.avatar_path,
        categories: prefs.categories, languages: prefs.languages.length ? prefs.languages : ['en'], group_size: prefs.group_size,
        availability: prefs.availability, beginner_friendly_only: prefs.beginner_friendly_only, mbti: prefs.mbti ?? '', zodiac: prefs.zodiac ?? '',
        share_mbti: prefs.share_mbti, share_zodiac: prefs.share_zodiac, discoverable: prefs.discoverable,
      })
    })
  }, [profile, prefs, d])

  useEffect(() => { if (profile?.onboarded) navigate('/app', { replace: true }) }, [profile, navigate])

  if (!d || !session) return <Spinner />
  const errors = draftErrors(d, 'about')
  const set = (patch: Partial<Draft>) => setD((x) => ({ ...x!, ...patch }))
  const last = step === STEPS.length - 1

  async function next() {
    setError(null)
    if (step === 0 && Object.keys(errors).length) return setError(tx('Fix the highlighted fields to continue.', 'แก้ไขช่องที่ไฮไลต์ก่อนไปต่อ'))
    if (!last) { setDir(1); setStep(step + 1); window.scrollTo({ top: 0 }); return }
    setBusy(true)
    try {
      await saveDraft(session!.user.id, d!, { onboarded: true })
      await refresh()
      navigate('/app', { replace: true })
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  const s = STEPS[step]
  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex max-w-4xl items-center justify-between px-5 py-5">
        <Wordmark />
        <p className="text-sm font-semibold text-ink-3 tabular" aria-live="polite">{tx(`Step ${step + 1} of ${STEPS.length}`, `ขั้นที่ ${step + 1} จาก ${STEPS.length}`)}</p>
      </header>
      <div className="mx-auto max-w-4xl px-5">
        <div className="flex gap-1.5" aria-hidden>
          {STEPS.map((x, i) => (
            <div key={x.key} className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
              <motion.div className="h-full bg-violet" initial={false} animate={{ width: i <= step ? '100%' : '0%' }} transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }} />
            </div>
          ))}
        </div>
      </div>
      <main className="mx-auto max-w-4xl px-5 pt-10 pb-32">
        <AnimatePresence mode="wait" custom={dir}>
          <motion.section key={s.key} custom={dir}
            initial={{ opacity: 0, x: dir * 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -24 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }} aria-labelledby="step-title">
            <h1 id="step-title" className="text-[clamp(2.25rem,6vw,3.75rem)] leading-none font-extrabold">{tx(s.title[0], s.title[1])}</h1>
            <p className="mt-3 mb-8 max-w-xl text-[17px] text-ink-2">{tx(s.sub[0], s.sub[1])}</p>
            {s.key === 'about' && <AboutFields d={d} set={set} errors={error ? errors : {}} userId={session.user.id} />}
            {s.key === 'interests' && <InterestFields d={d} set={set} />}
            {s.key === 'comfort' && <ComfortFields d={d} set={set} />}
            {s.key === 'icebreakers' && <IcebreakerFields d={d} set={set} />}
          </motion.section>
        </AnimatePresence>
        {error && <div className="mt-6"><ErrorNote message={error} /></div>}
      </main>
      <footer className="fixed inset-x-0 bottom-0 border-t border-line bg-ivory/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-5 py-3">
          <Button variant="ghost" onClick={() => { setDir(-1); setStep(step - 1) }} disabled={step === 0}>{t('common.back')}</Button>
          <div className="flex gap-2">
            {step > 0 && !last && <Button variant="ghost" onClick={() => { setDir(1); setStep(step + 1) }}>{t('common.skip')}</Button>}
            <Button size="lg" onClick={next} busy={busy}>{last ? tx('Finish and explore', 'เสร็จแล้ว ไปสำรวจกัน') : t('common.continue')}</Button>
          </div>
        </div>
      </footer>
    </div>
  )
}
