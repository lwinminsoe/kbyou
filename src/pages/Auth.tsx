import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { Info, MailCheck } from 'lucide-react'
import { Button, ErrorNote, Field, Input, LangToggle, SunMark, Wordmark } from '../components/ui'
import { SESSION_ENDED_KEY, useAuth } from '../lib/auth'
import { useI18n } from '../lib/i18n'
import type { MemberType } from '../lib/domain'
import { errorMessage, supabase } from '../lib/supabase'

const DEMO = [
  { email: 'mali@demo.kbyou.app', who: ['Mali — student, organises a jam night', 'มะลิ — นักศึกษา ผู้จัดดนตรีแจม'] },
  { email: 'ploy@demo.kbyou.app', who: ['Ploy — verified organizer, badminton', 'พลอย — ผู้จัดที่ยืนยันแล้ว แบดมินตัน'] },
  { email: 'kenji@demo.kbyou.app', who: ['Kenji — new international student', 'เคนจิ — นักศึกษาต่างชาติใหม่'] },
  { email: 'mod@demo.kbyou.app', who: ['Moderator — reviews reports', 'ผู้ดูแล — ตรวจสอบรายงาน'] },
]

export default function AuthPage() {
  const { session, loading } = useAuth()
  const { t, tx, lang } = useI18n()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/app'
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [memberType, setMemberType] = useState<MemberType>('student')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [checkEmail, setCheckEmail] = useState(false)
  const [ended] = useState(() => {
    const v = sessionStorage.getItem(SESSION_ENDED_KEY) === '1'
    sessionStorage.removeItem(SESSION_ENDED_KEY)
    return v
  })

  useEffect(() => { if (!loading && session) navigate(from, { replace: true }) }, [session, loading, from, navigate])

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (mode === 'signup' && name.trim().length < 1) return setError(tx('Tell us what to call you.', 'บอกชื่อที่อยากให้เราเรียกหน่อย'))
    if (password.length < 8) return setError(tx('Use a password with at least 8 characters.', 'ใช้รหัสผ่านอย่างน้อย 8 ตัวอักษร'))
    setBusy(true)
    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
        if (error) throw error.message === 'Invalid login credentials'
          ? new Error(tx('That email and password do not match. Check them, or create an account.', 'อีเมลหรือรหัสผ่านไม่ถูกต้อง ตรวจสอบอีกครั้ง หรือสร้างบัญชีใหม่')) : error
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(), password,
          options: { data: { display_name: name.trim(), member_type: memberType }, emailRedirectTo: `${window.location.origin}/onboarding` },
        })
        if (error) throw error
        if (!data.session) setCheckEmail(true)
      }
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden bg-brand p-12 text-ink lg:flex lg:flex-col">
        <Link to="/" className="relative z-10 w-fit" aria-label="KBYOU home"><Wordmark onBrand /></Link>
        <div className="relative z-10 mt-auto mb-40">
          <SunMark animate onBrand className="pointer-events-none absolute -right-28 -bottom-28 h-[420px] w-[420px] opacity-95" />
          <p className="relative z-10 font-poster text-[clamp(4rem,7vw,7rem)] leading-[0.86] font-extrabold">
            {lang === 'th' ? <>มากกว่า<br />เพื่อนร่วมชั้น</> : <>More than<br />classmates.</>}
          </p>
          <p className="relative z-10 mt-6 max-w-sm text-lg font-medium">
            {tx('Keep Bonding With You. Find something to do at KBU, someone to go with, and a group that already expects you.', 'Keep Bonding With You — หากิจกรรมทำที่ ม.เกษมบัณฑิต หาเพื่อนไปด้วย และกลุ่มที่รอคุณอยู่แล้ว')}
          </p>
        </div>
      </aside>

      <main className="flex flex-col px-5 py-8 sm:px-10 lg:px-16 lg:py-12">
        <div className="mb-10 flex items-center justify-between gap-4 lg:mb-0 lg:justify-end">
          <Link to="/" className="lg:hidden" aria-label="KBYOU home"><Wordmark /></Link>
          <LangToggle />
        </div>
        <div className="mx-auto w-full max-w-md lg:my-auto">
          <AnimatePresence mode="wait">
            {checkEmail ? (
              <motion.div key="check" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-4">
                <MailCheck className="size-10 text-brand" aria-hidden />
                <h1 className="text-3xl font-extrabold">{tx('Check your inbox', 'ตรวจสอบอีเมลของคุณ')}</h1>
                <p className="text-ink-2">{tx('We sent a confirmation link to', 'เราส่งลิงก์ยืนยันไปที่')} <strong>{email}</strong>. {tx('Open it on this device to finish creating your account.', 'เปิดลิงก์บนอุปกรณ์นี้เพื่อสร้างบัญชีให้เสร็จ')}</p>
                <Button variant="secondary" onClick={() => { setCheckEmail(false); setMode('signin') }}>{tx('Back to sign in', 'กลับไปเข้าสู่ระบบ')}</Button>
              </motion.div>
            ) : (
              <motion.div key="form" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                <h1 className="text-[2.5rem] leading-tight font-extrabold">{mode === 'signin' ? tx('Welcome back', 'ยินดีต้อนรับกลับมา') : tx('Join KBYOU', 'เข้าร่วม KBYOU')}</h1>
                <p className="mt-2 text-ink-2">{mode === 'signin' ? tx('Sign in to see what is happening around campus.', 'เข้าสู่ระบบเพื่อดูว่ามีอะไรเกิดขึ้นในมหาวิทยาลัย') : tx('For KBU students, teachers and staff.', 'สำหรับนักศึกษา อาจารย์ และบุคลากร ม.เกษมบัณฑิต')}</p>

                <div role="tablist" aria-label={tx('Account', 'บัญชี')} className="mt-8 flex rounded-full border-[1.5px] border-line bg-paper p-1">
                  {(['signin', 'signup'] as const).map((m) => (
                    <button key={m} role="tab" type="button" aria-selected={mode === m} onClick={() => { setMode(m); setError(null) }}
                      className="relative min-h-10 flex-1 rounded-full text-[15px] font-semibold">
                      {mode === m && <motion.span layoutId="auth-tab" className="absolute inset-0 rounded-full bg-ink" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
                      <span className={`relative ${mode === m ? 'text-paper' : 'text-ink-2'}`}>{m === 'signin' ? tx('Sign in', 'เข้าสู่ระบบ') : tx('Create account', 'สร้างบัญชี')}</span>
                    </button>
                  ))}
                </div>

                {ended && (
                  <p role="status" className="mt-6 rounded-[10px] border-[1.5px] border-line bg-paper px-4 py-3 text-sm text-ink">
                    {tx('Your previous session ended because that account no longer exists on this server. Sign in again or create an account.', 'เซสชันก่อนหน้าสิ้นสุดแล้ว เพราะไม่พบบัญชีนั้นในเซิร์ฟเวอร์นี้ กรุณาเข้าสู่ระบบใหม่หรือสร้างบัญชี')}
                  </p>
                )}
                <form onSubmit={submit} className="mt-6 flex flex-col gap-4" noValidate>
                  {mode === 'signup' && (<>
                    <Field label={tx('What should people call you?', 'อยากให้คนอื่นเรียกคุณว่าอะไร?')} htmlFor="name">
                      <Input id="name" autoComplete="nickname" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required />
                    </Field>
                    <fieldset>
                      <legend className="mb-1.5 text-sm font-semibold">{tx('I am a', 'ฉันเป็น')}</legend>
                      <div className="flex gap-2">
                        {(['student', 'teacher', 'staff'] as MemberType[]).map((m) => (
                          <label key={m} className="flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-[10px] border-[1.5px] border-line bg-paper text-[15px] font-medium has-checked:border-ink has-checked:bg-ink has-checked:text-paper has-focus-visible:outline-2 has-focus-visible:outline-brand-deep">
                            <input type="radio" name="mtype" value={m} checked={memberType === m} onChange={() => setMemberType(m)} className="sr-only" />
                            {t(`member.${m}`)}
                          </label>
                        ))}
                      </div>
                      {memberType !== 'student' && <p className="mt-1.5 text-[13px] text-ink-3">{tx('Teacher and staff accounts show as unverified until a KBYOU moderator confirms them.', 'บัญชีอาจารย์และบุคลากรจะแสดงว่ายังไม่ยืนยัน จนกว่าผู้ดูแล KBYOU จะยืนยัน')}</p>}
                    </fieldset>
                  </>)}
                  <Field label={tx('Email', 'อีเมล')} htmlFor="email">
                    <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                  </Field>
                  <Field label={tx('Password', 'รหัสผ่าน')} htmlFor="password" hint={mode === 'signup' ? tx('At least 8 characters.', 'อย่างน้อย 8 ตัวอักษร') : undefined}>
                    <Input id="password" type="password" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                      value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
                  </Field>
                  {error && <ErrorNote message={error} />}
                  <Button type="submit" size="lg" busy={busy} className="mt-1">{mode === 'signin' ? tx('Sign in', 'เข้าสู่ระบบ') : tx('Create account', 'สร้างบัญชี')}</Button>
                </form>

                <p className="mt-5 flex gap-2 text-[13px] text-ink-3">
                  <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                  {tx('KBU single sign-on is not connected yet. It will be added once the university grants identity-provider access; until then, use email.', 'ยังไม่ได้เชื่อมต่อการเข้าสู่ระบบด้วยบัญชีมหาวิทยาลัย จะเพิ่มเมื่อมหาวิทยาลัยอนุญาต ระหว่างนี้ใช้อีเมลไปก่อน')}
                </p>

                <section aria-labelledby="demo-h" className="mt-10 rounded-card border-[1.5px] border-dashed border-ink-3 p-4">
                  <h2 id="demo-h" className="text-base font-bold">{tx('Demo accounts (synthetic, for judging and testing)', 'บัญชีตัวอย่าง (สมมติ สำหรับกรรมการและการทดสอบ)')}</h2>
                  <p className="mt-1 text-[13px] text-ink-3">{tx('These are not real students. Each account has its own password, shared privately with testers. Choose one to fill in the email.', 'ไม่ใช่นักศึกษาจริง แต่ละบัญชีมีรหัสผ่านของตัวเองซึ่งแจ้งผู้ทดสอบเป็นการส่วนตัว เลือกบัญชีเพื่อกรอกอีเมล')}</p>
                  <ul className="mt-3 flex flex-col gap-1">
                    {DEMO.map((d) => (
                      <li key={d.email}>
                        <button type="button" onClick={() => { setMode('signin'); setEmail(d.email); setPassword(''); setError(null); document.getElementById('password')?.focus() }}
                          className="w-full rounded-lg px-2 py-2 text-left text-sm hover:bg-sand">
                          <span className="font-semibold">{tx(d.who[0], d.who[1])}</span><br /><span className="text-ink-3">{d.email}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  )
}
