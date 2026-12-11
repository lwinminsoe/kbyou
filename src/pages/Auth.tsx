import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { Info, MailCheck } from 'lucide-react'
import { Button, ErrorNote, Field, Input, VennMark, Wordmark } from '../components/ui'
import { useAuth } from '../lib/auth'
import { useI18n } from '../lib/i18n'
import type { MemberType } from '../lib/domain'
import { errorMessage, supabase } from '../lib/supabase'

const DEMO = [
  { email: 'mali@demo.kbyou.app', who: 'Mali — student, organises a jam night' },
  { email: 'ploy@demo.kbyou.app', who: 'Ploy — verified organizer, badminton' },
  { email: 'kenji@demo.kbyou.app', who: 'Kenji — new international student' },
  { email: 'mod@demo.kbyou.app', who: 'Moderator — reviews reports' },
]
const DEMO_PASSWORD = 'kbyou-demo-2026'

export default function AuthPage() {
  const { session, loading } = useAuth()
  const { t } = useI18n()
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

  useEffect(() => { if (!loading && session) navigate(from, { replace: true }) }, [session, loading, from, navigate])

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (mode === 'signup' && name.trim().length < 1) return setError('Tell us what to call you.')
    if (password.length < 8) return setError('Use a password with at least 8 characters.')
    setBusy(true)
    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
        if (error) throw error.message === 'Invalid login credentials'
          ? new Error('That email and password do not match. Check them, or create an account.') : error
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
      <aside className="relative hidden overflow-hidden bg-ink p-12 text-paper lg:flex lg:flex-col">
        <Link to="/" className="text-paper" aria-label="KBYOU home"><Wordmark /></Link>
        <div className="mt-auto">
          <VennMark animate className="mb-10 h-40 w-60" />
          <p className="font-display text-[clamp(3rem,5vw,5rem)] leading-[0.95] font-extrabold tracking-[-0.04em]">
            More than<br />classmates.
          </p>
          <p className="mt-6 max-w-md text-lg text-paper/75">
            Keep Bonding With You. Find something to do at KBU, someone to go with, and a group that already expects you.
          </p>
        </div>
      </aside>

      <main className="flex flex-col px-5 py-8 sm:px-10 lg:px-16 lg:py-12">
        <Link to="/" className="mb-10 lg:hidden" aria-label="KBYOU home"><Wordmark /></Link>
        <div className="mx-auto w-full max-w-md lg:my-auto">
          <AnimatePresence mode="wait">
            {checkEmail ? (
              <motion.div key="check" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-4">
                <MailCheck className="size-10 text-violet" aria-hidden />
                <h1 className="text-3xl font-extrabold">Check your inbox</h1>
                <p className="text-ink-2">We sent a confirmation link to <strong>{email}</strong>. Open it on this device to finish creating your account.</p>
                <Button variant="secondary" onClick={() => { setCheckEmail(false); setMode('signin') }}>Back to sign in</Button>
              </motion.div>
            ) : (
              <motion.div key="form" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                <h1 className="text-[2.5rem] leading-tight font-extrabold">{mode === 'signin' ? 'Welcome back' : 'Join KBYOU'}</h1>
                <p className="mt-2 text-ink-2">{mode === 'signin' ? 'Sign in to see what is happening around campus.' : 'For KBU students, teachers and staff.'}</p>

                <div role="tablist" aria-label="Account" className="mt-8 flex rounded-full border-[1.5px] border-line bg-paper p-1">
                  {(['signin', 'signup'] as const).map((m) => (
                    <button key={m} role="tab" type="button" aria-selected={mode === m} onClick={() => { setMode(m); setError(null) }}
                      className="relative min-h-10 flex-1 rounded-full text-[15px] font-semibold">
                      {mode === m && <motion.span layoutId="auth-tab" className="absolute inset-0 rounded-full bg-ink" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
                      <span className={`relative ${mode === m ? 'text-paper' : 'text-ink-2'}`}>{m === 'signin' ? 'Sign in' : 'Create account'}</span>
                    </button>
                  ))}
                </div>

                <form onSubmit={submit} className="mt-6 flex flex-col gap-4" noValidate>
                  {mode === 'signup' && (<>
                    <Field label="What should people call you?" htmlFor="name">
                      <Input id="name" autoComplete="nickname" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required />
                    </Field>
                    <fieldset>
                      <legend className="mb-1.5 text-sm font-semibold">I am a</legend>
                      <div className="flex gap-2">
                        {(['student', 'teacher', 'staff'] as MemberType[]).map((m) => (
                          <label key={m} className="flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-[10px] border-[1.5px] border-line bg-paper text-[15px] font-medium has-checked:border-ink has-checked:bg-ink has-checked:text-paper has-focus-visible:outline-2 has-focus-visible:outline-violet">
                            <input type="radio" name="mtype" value={m} checked={memberType === m} onChange={() => setMemberType(m)} className="sr-only" />
                            {t(`member.${m}`)}
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  </>)}
                  <Field label="Email" htmlFor="email">
                    <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                  </Field>
                  <Field label="Password" htmlFor="password" hint={mode === 'signup' ? 'At least 8 characters.' : undefined}>
                    <Input id="password" type="password" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                      value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
                  </Field>
                  {error && <ErrorNote message={error} />}
                  <Button type="submit" size="lg" busy={busy} className="mt-1">{mode === 'signin' ? 'Sign in' : 'Create account'}</Button>
                </form>

                <p className="mt-5 flex gap-2 text-[13px] text-ink-3">
                  <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                  KBU single sign-on is not connected yet. It will be added once the university grants identity-provider access; until then, use email.
                </p>

                <section aria-labelledby="demo-h" className="mt-10 rounded-card border-[1.5px] border-dashed border-ink-3 p-4">
                  <h2 id="demo-h" className="text-base font-bold">Demo accounts (synthetic, for judging and testing)</h2>
                  <p className="mt-1 text-[13px] text-ink-3">These are not real students. Password for all: <code className="font-semibold text-ink-2">{DEMO_PASSWORD}</code></p>
                  <ul className="mt-3 flex flex-col gap-1">
                    {DEMO.map((d) => (
                      <li key={d.email}>
                        <button type="button" onClick={() => { setMode('signin'); setEmail(d.email); setPassword(DEMO_PASSWORD); setError(null) }}
                          className="w-full rounded-lg px-2 py-2 text-left text-sm hover:bg-sand">
                          <span className="font-semibold">{d.who}</span><br /><span className="text-ink-3">{d.email}</span>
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
