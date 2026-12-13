import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { KeyRound } from 'lucide-react'
import { Button, ErrorNote, Field, Input, LangToggle, Spinner, Wordmark } from '../components/ui'
import { useAuth } from '../lib/auth'
import { useI18n } from '../lib/i18n'
import { authLink, errorMessage, RECOVERY_KEY, supabase } from '../lib/supabase'

/** Landing page for the password reset email. Shows the form only for a session that came from a recovery link. */
export default function ResetPassword() {
  const { session, loading } = useAuth()
  const { tx } = useI18n()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  // The link's error (expired, already used) is shown here once, not again on the sign-in page.
  const [linkError] = useState(() => authLink.error)
  useEffect(() => { authLink.error = null }, [])
  // Survives a reload: supabase-js removes the link details from the URL after reading them.
  const fromRecoveryLink = !linkError && sessionStorage.getItem(RECOVERY_KEY) === '1'
  useEffect(() => { if (!loading && !session) sessionStorage.removeItem(RECOVERY_KEY) }, [loading, session])
  const focusOnMount = useCallback((el: HTMLElement | null) => el?.focus(), [])

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (password.length < 8) return setError(tx('Use a password with at least 8 characters.', 'ใช้รหัสผ่านอย่างน้อย 8 ตัวอักษร'))
    if (password !== confirm) return setError(tx('The two passwords do not match.', 'รหัสผ่านทั้งสองช่องไม่ตรงกัน'))
    setBusy(true)
    try {
      const { error } = await supabase.auth.updateUser({ password })
      if (error) throw error
      sessionStorage.removeItem(RECOVERY_KEY)
      setDone(true) // only after the server confirmed the change
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  let body
  if (loading) body = <Spinner />
  else if (done) body = (
    <div role="status" className="flex flex-col gap-4">
      <h1 ref={focusOnMount} tabIndex={-1} className="text-3xl font-extrabold outline-none">{tx('Password changed', 'เปลี่ยนรหัสผ่านแล้ว')}</h1>
      <p className="text-ink-2">{tx('Use your new password next time you sign in.', 'ครั้งต่อไปให้ใช้รหัสผ่านใหม่ในการเข้าสู่ระบบ')}</p>
      <Button onClick={() => navigate('/app', { replace: true })}>{tx('Continue to KBYOU', 'ไปที่ KBYOU')}</Button>
    </div>
  )
  else if (!session || !fromRecoveryLink) body = (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-extrabold">{linkError ? tx('This link no longer works', 'ลิงก์นี้ใช้ไม่ได้แล้ว') : tx('Open the link from your email', 'เปิดลิงก์จากอีเมลของคุณ')}</h1>
      <p className="text-ink-2">
        {linkError
          ? tx('Reset links work once and expire after an hour. Ask for a new one and use the newest email.', 'ลิงก์รีเซ็ตใช้ได้ครั้งเดียวและหมดอายุใน 1 ชั่วโมง ขอลิงก์ใหม่แล้วใช้อีเมลฉบับล่าสุด')
          : tx('To set a new password, use the reset link we emailed you.', 'หากต้องการตั้งรหัสผ่านใหม่ ให้ใช้ลิงก์รีเซ็ตที่เราส่งไปทางอีเมล')}
      </p>
      <Link to="/auth?mode=forgot" className="w-fit rounded-full bg-ink px-5 py-2.5 text-[15px] font-semibold text-paper">{tx('Send a new link', 'ส่งลิงก์ใหม่')}</Link>
    </div>
  )
  else body = (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <KeyRound className="size-9 text-brand" aria-hidden />
      <h1 className="text-3xl font-extrabold">{tx('Choose a new password', 'ตั้งรหัสผ่านใหม่')}</h1>
      <p className="text-ink-2">{tx('For', 'สำหรับ')} <strong>{session.user.email}</strong></p>
      <Field label={tx('New password', 'รหัสผ่านใหม่')} htmlFor="new-password" hint={tx('At least 8 characters.', 'อย่างน้อย 8 ตัวอักษร')}>
        <Input id="new-password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
      </Field>
      <Field label={tx('Type it again', 'พิมพ์อีกครั้ง')} htmlFor="confirm-password">
        <Input id="confirm-password" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required minLength={8} />
      </Field>
      {error && <ErrorNote message={error} />}
      <Button type="submit" size="lg" busy={busy}>{tx('Save new password', 'บันทึกรหัสผ่านใหม่')}</Button>
    </form>
  )

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 py-8">
      <div className="mb-10 flex items-center justify-between">
        <Link to="/" aria-label="KBYOU home"><Wordmark /></Link>
        <LangToggle />
      </div>
      <div className="my-auto">{body}</div>
    </main>
  )
}
