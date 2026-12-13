import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { Info, MailCheck } from 'lucide-react'
import { Button, ErrorNote, Field, Input, LangToggle, Wordmark } from '../components/ui'
import { PHOTOS } from '../lib/photos'
import { PhotoImg } from '../components/Cover'
import { SESSION_ENDED_KEY, useAuth } from '../lib/auth'
import { useI18n } from '../lib/i18n'
import type { MemberType } from '../lib/domain'
import { authLink, errorMessage, supabase } from '../lib/supabase'
import { rovingKeyDown } from '../lib/a11y'


export default function AuthPage() {
  const { session, loading } = useAuth()
  const { t, tx, lang } = useI18n()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/app'
  const [mode, setMode] = useState<'signin' | 'signup' | 'forgot'>(() => {
    const m = new URLSearchParams(location.search).get('mode')
    return m === 'signup' || m === 'forgot' ? m : 'signin'
  })
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [memberType, setMemberType] = useState<MemberType>('student')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [checkEmail, setCheckEmail] = useState(false)
  const [resetSent, setResetSent] = useState(false)
  const [unconfirmed, setUnconfirmed] = useState(false)
  const [resentTo, setResentTo] = useState<string | null>(null)
  const [resending, setResending] = useState(false)
  // An emailed link that failed (expired, already used) lands here with the reason in the URL. Shown once.
  const [linkError] = useState(() => Boolean(authLink.error))
  useEffect(() => { authLink.error = null }, [])
  // Move focus to the email field after switching between sign in and reset, so keyboard users are not lost.
  const wantFocus = useRef(false)
  const focusEmail = useCallback(() => {
    const el = wantFocus.current ? document.getElementById('email') : null
    if (el) { wantFocus.current = false; el.focus() }
  }, [])
  useEffect(focusEmail, [mode, focusEmail])
  const focusOnMount = useCallback((el: HTMLElement | null) => el?.focus(), [])
  const switchMode = (m: typeof mode) => { wantFocus.current = true; setMode(m); setError(null); setUnconfirmed(false); setResentTo(null) }
  const [ended] = useState(() => {
    const v = sessionStorage.getItem(SESSION_ENDED_KEY) === '1'
    sessionStorage.removeItem(SESSION_ENDED_KEY)
    return v
  })

  useEffect(() => { if (!loading && session) navigate(from, { replace: true }) }, [session, loading, from, navigate])

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(null); setUnconfirmed(false); setResentTo(null)
    if (!email.trim()) return setError(tx('Enter your email.', 'กรอกอีเมลของคุณ'))
    if (mode === 'forgot') {
      setBusy(true)
      try {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/auth/reset` })
        // A repeat request for a real account is rate limited while an unknown address is not. Answer both
        // the same way so the form never reveals whether an account exists.
        if (error && error.code !== 'over_email_send_rate_limit') throw error
        setResetSent(true)
      } catch (err) {
        setError(errorMessage(err))
      } finally {
        setBusy(false)
      }
      return
    }
    if (mode === 'signup' && name.trim().length < 1) return setError(tx('Tell us what to call you.', 'บอกชื่อที่อยากให้เราเรียกหน่อย'))
    if (password.length < 8) return setError(tx('Use a password with at least 8 characters.', 'ใช้รหัสผ่านอย่างน้อย 8 ตัวอักษร'))
    setBusy(true)
    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
        if (error?.code === 'email_not_confirmed') setUnconfirmed(true)
        if (error) throw error.message === 'Invalid login credentials'
          ? new Error(tx('That email and password do not match. Check them, or create an account.', 'อีเมลหรือรหัสผ่านไม่ถูกต้อง ตรวจสอบอีกครั้ง หรือสร้างบัญชีใหม่')) : error
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(), password,
          options: { data: { display_name: name.trim(), member_type: memberType }, emailRedirectTo: `${window.location.origin}/auth` },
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

  async function resendConfirmation() {
    const to = email.trim()
    setResending(true); setError(null)
    try {
      const { error } = await supabase.auth.resend({ type: 'signup', email: to, options: { emailRedirectTo: `${window.location.origin}/auth` } })
      if (error) throw error
      setResentTo(to)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setResending(false)
    }
  }

  const backToSignIn = () => { switchMode('signin'); setResetSent(false) }

  return (
    <div className="grid grid-cols-1 min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel: real campus-life photography with the promise set on it */}
      <aside className="relative hidden overflow-hidden bg-ink p-12 text-paper lg:flex lg:flex-col">
        <PhotoImg photo={PHOTOS.cafe} sizes="50vw" eager className="absolute inset-0 bg-ink" />
        <div aria-hidden className="absolute inset-0 bg-[linear-gradient(to_top,rgb(24_24_24/0.9)_0%,rgb(24_24_24/0.35)_55%,rgb(24_24_24/0.15)_100%)]" />
        <Link to="/" className="relative z-10 w-fit rounded-full bg-paper px-4 py-2 text-ink" aria-label="KBYOU home"><Wordmark /></Link>
        <div className="relative z-10 mt-auto">
          <p className="font-poster text-[clamp(4rem,7vw,7.25rem)] leading-[0.86] font-extrabold">
            {lang === 'th' ? <>มากกว่า<br />เพื่อนร่วมชั้น</> : <>More than<br />classmates.</>}
          </p>
          <p className="mt-6 max-w-md text-xl font-medium text-paper/90">
            {tx('Discover activities. Meet your people. Make university life yours.', 'ค้นพบกิจกรรม เจอเพื่อนที่ใช่ ทำให้ชีวิตมหาวิทยาลัยเป็นของคุณ')}
          </p>
        </div>
      </aside>

      <main className="flex flex-col px-5 py-8 sm:px-10 lg:px-16 lg:py-12">
        <div className="mb-6 flex items-center justify-between gap-4 lg:mb-0 lg:justify-end">
          <Link to="/" className="lg:hidden" aria-label="KBYOU home"><Wordmark /></Link>
          <LangToggle />
        </div>
        <div className="relative mb-8 aspect-[16/9] overflow-hidden rounded-[18px] bg-ink lg:hidden" aria-hidden>
          <PhotoImg photo={PHOTOS.cafe} sizes="100vw" eager className="bg-ink" />
          <div className="absolute inset-0 bg-[linear-gradient(to_top,rgb(24_24_24/0.85),rgb(24_24_24/0)_65%)]" />
          <p className="absolute bottom-4 left-5 font-poster text-[40px] leading-[0.88] font-extrabold text-paper">{lang === 'th' ? <>มากกว่า<br />เพื่อนร่วมชั้น</> : <>More than<br />classmates.</>}</p>
        </div>
        <div className="mx-auto w-full max-w-md lg:my-auto">
          <AnimatePresence mode="wait">
            {resetSent ? (
              <motion.div key="reset" role="status" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-4">
                <MailCheck className="size-10 text-brand" aria-hidden />
                <h1 ref={focusOnMount} tabIndex={-1} className="text-3xl font-extrabold outline-none">{tx('Check your inbox', 'ตรวจสอบอีเมลของคุณ')}</h1>
                <p className="text-ink-2">{tx('If an account exists for', 'หากมีบัญชีสำหรับ')} <strong>{email}</strong>{tx(', we sent a link to choose a new password. It works once and expires in an hour.', ' เราได้ส่งลิงก์สำหรับตั้งรหัสผ่านใหม่แล้ว ลิงก์ใช้ได้ครั้งเดียวและหมดอายุใน 1 ชั่วโมง')}</p>
                <Button variant="secondary" onClick={backToSignIn}>{tx('Back to sign in', 'กลับไปเข้าสู่ระบบ')}</Button>
              </motion.div>
            ) : checkEmail ? (
              <motion.div key="check" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-4">
                <MailCheck className="size-10 text-brand" aria-hidden />
                <h1 ref={focusOnMount} tabIndex={-1} className="text-3xl font-extrabold outline-none">{tx('Check your inbox', 'ตรวจสอบอีเมลของคุณ')}</h1>
                <p className="text-ink-2">{tx('We sent a confirmation link to', 'เราส่งลิงก์ยืนยันไปที่')} <strong>{email}</strong>. {tx('Open it on this device to finish creating your account.', 'เปิดลิงก์บนอุปกรณ์นี้เพื่อสร้างบัญชีให้เสร็จ')}</p>
                <Button variant="secondary" onClick={() => { setCheckEmail(false); setMode('signin') }}>{tx('Back to sign in', 'กลับไปเข้าสู่ระบบ')}</Button>
              </motion.div>
            ) : (
              <motion.div key="form" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} onAnimationComplete={focusEmail}>
                <h1 className="text-[2.5rem] leading-tight font-extrabold">{mode === 'forgot' ? tx('Reset your password', 'รีเซ็ตรหัสผ่าน') : mode === 'signin' ? tx('Welcome back', 'ยินดีต้อนรับกลับมา') : tx('Join KBYOU', 'เข้าร่วม KBYOU')}</h1>
                <p className="mt-2 text-ink-2">{mode === 'forgot' ? tx('Enter the email you signed up with. We will send you a link.', 'กรอกอีเมลที่ใช้สมัคร แล้วเราจะส่งลิงก์ไปให้') : mode === 'signin' ? tx('Sign in to see what is happening around campus.', 'เข้าสู่ระบบเพื่อดูว่ามีอะไรเกิดขึ้นในมหาวิทยาลัย') : tx('For KBU students, teachers and staff.', 'สำหรับนักศึกษา อาจารย์ และบุคลากร ม.เกษมบัณฑิต')}</p>

                {mode !== 'forgot' && <div role="tablist" aria-label={tx('Account', 'บัญชี')} onKeyDown={rovingKeyDown} className="mt-8 flex rounded-full border-[1.5px] border-line bg-paper p-1">
                  {(['signin', 'signup'] as const).map((m) => (
                    <button key={m} role="tab" type="button" aria-selected={mode === m} tabIndex={mode === m ? 0 : -1} onClick={() => { setMode(m); setError(null); setUnconfirmed(false); setResentTo(null) }}
                      className="relative min-h-10 flex-1 rounded-full text-[15px] font-semibold">
                      {mode === m && <motion.span layoutId="auth-tab" className="absolute inset-0 rounded-full bg-ink" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
                      <span className={`relative ${mode === m ? 'text-paper' : 'text-ink-2'}`}>{m === 'signin' ? tx('Sign in', 'เข้าสู่ระบบ') : tx('Create account', 'สร้างบัญชี')}</span>
                    </button>
                  ))}
                </div>}

                {ended && (
                  <p role="status" className="mt-6 rounded-[10px] border-[1.5px] border-line bg-paper px-4 py-3 text-sm text-ink">
                    {tx('Your previous session ended because that account no longer exists on this server. Sign in again or create an account.', 'เซสชันก่อนหน้าสิ้นสุดแล้ว เพราะไม่พบบัญชีนั้นในเซิร์ฟเวอร์นี้ กรุณาเข้าสู่ระบบใหม่หรือสร้างบัญชี')}
                  </p>
                )}
                {linkError && (
                  <p role="alert" className="mt-6 rounded-[10px] border-[1.5px] border-line bg-paper px-4 py-3 text-sm text-ink">
                    {tx('That link has expired or was already used. Sign in, or ask for a new link.', 'ลิงก์นั้นหมดอายุหรือถูกใช้ไปแล้ว เข้าสู่ระบบ หรือขอลิงก์ใหม่')}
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
                  {mode !== 'forgot' && <Field label={tx('Password', 'รหัสผ่าน')} htmlFor="password" hint={mode === 'signup' ? tx('At least 8 characters.', 'อย่างน้อย 8 ตัวอักษร') : undefined}>
                    <Input id="password" type="password" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                      value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
                  </Field>}
                  {mode === 'signin' && (
                    <button type="button" onClick={() => switchMode('forgot')}
                      className="-my-2 min-h-10 w-fit text-sm font-semibold text-brand-deep underline-offset-4 hover:underline">
                      {tx('Forgot password?', 'ลืมรหัสผ่าน?')}
                    </button>
                  )}
                  {error && <ErrorNote message={error} />}
                  {unconfirmed && (resentTo
                    ? <p role="status" className="text-sm text-ink-2">{tx('We sent a new confirmation link to', 'เราส่งลิงก์ยืนยันใหม่ไปที่')} <strong>{resentTo}</strong>.</p>
                    : <Button type="button" variant="secondary" busy={resending} disabled={busy} onClick={resendConfirmation}>{tx('Send the confirmation email again', 'ส่งอีเมลยืนยันอีกครั้ง')}</Button>)}
                  <Button type="submit" size="lg" busy={busy} disabled={resending} className="mt-1">{mode === 'forgot' ? tx('Send reset link', 'ส่งลิงก์รีเซ็ต') : mode === 'signin' ? tx('Sign in', 'เข้าสู่ระบบ') : tx('Create account', 'สร้างบัญชี')}</Button>
                  {mode === 'forgot' && <Button type="button" variant="ghost" onClick={backToSignIn}>{tx('Back to sign in', 'กลับไปเข้าสู่ระบบ')}</Button>}
                </form>

                <p className="mt-5 flex gap-2 text-[13px] text-ink-3">
                  <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                  {tx('KBU single sign-on isn’t connected yet — please use your email for now.', 'ยังไม่ได้เชื่อมต่อการเข้าสู่ระบบด้วยบัญชีมหาวิทยาลัย — ใช้อีเมลไปก่อน')}
                </p>

              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  )
}
