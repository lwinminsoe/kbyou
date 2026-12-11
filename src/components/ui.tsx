import { forwardRef, useId, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { motion } from 'motion/react'
import { clsx } from 'clsx'
import { AlertCircle, Loader2 } from 'lucide-react'
import { publicFileUrl } from '../lib/supabase'
import { useI18n } from '../lib/i18n'

type Variant = 'primary' | 'secondary' | 'ghost' | 'lime' | 'danger'

const variants: Record<Variant, string> = {
  primary: 'bg-ink text-paper hover:bg-violet-deep',
  secondary: 'bg-paper text-ink border-[1.5px] border-ink hover:bg-sand',
  ghost: 'text-ink-2 hover:bg-sand hover:text-ink',
  lime: 'bg-lime text-ink hover:bg-lime-deep',
  danger: 'bg-paper text-danger border-[1.5px] border-danger/40 hover:bg-coral-soft',
}

export const Button = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant; busy?: boolean; size?: 'md' | 'lg' | 'sm'
}>(function Button({ variant = 'primary', busy, size = 'md', className, children, disabled, ...rest }, ref) {
  return (
    <button
      ref={ref}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={clsx(
        'inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-[background-color,color,transform] duration-150',
        'active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100',
        size === 'lg' && 'min-h-13 px-7 text-base',
        size === 'md' && 'min-h-11 px-5 text-[15px]',
        size === 'sm' && 'min-h-9 px-3.5 text-sm',
        variants[variant], className,
      )}
      {...rest}
    >
      {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  )
})

export function Field({ label, hint, error, children, htmlFor }: {
  label: string; hint?: ReactNode; error?: string | null; children: ReactNode; htmlFor: string
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-semibold text-ink">{label}</label>
      {children}
      {hint && !error && <p className="text-[13px] text-ink-3">{hint}</p>}
      {error && <p className="flex items-center gap-1.5 text-[13px] font-medium text-danger" role="alert"><AlertCircle className="size-3.5" aria-hidden />{error}</p>}
    </div>
  )
}

const inputBase = 'w-full rounded-[10px] border-[1.5px] border-line bg-paper px-3.5 text-[15px] text-ink placeholder:text-ink-3 transition-colors hover:border-ink-3 focus:border-violet focus:outline-none aria-[invalid=true]:border-danger'

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...p }, ref) {
  return <input ref={ref} className={clsx(inputBase, 'min-h-11', className)} {...p} />
})
export function Textarea({ className, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={clsx(inputBase, 'min-h-24 py-2.5 leading-relaxed', className)} {...p} />
}
export function Select({ className, children, ...p }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={clsx(inputBase, 'min-h-11 appearance-auto', className)} {...p}>{children}</select>
}

/** Toggle chip used for preferences and filters. aria-pressed carries the state. */
export function Chip({ selected, onClick, children, icon, className }: {
  selected: boolean; onClick: () => void; children: ReactNode; icon?: ReactNode; className?: string
}) {
  return (
    <motion.button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      whileTap={{ scale: 0.94 }}
      className={clsx(
        'inline-flex min-h-10 items-center gap-2 rounded-full border-[1.5px] px-4 text-sm font-medium transition-colors',
        selected ? 'border-ink bg-ink text-paper' : 'border-line bg-paper text-ink-2 hover:border-ink-3 hover:text-ink',
        className,
      )}
    >
      {icon}
      {children}
    </motion.button>
  )
}

export function Spinner({ label }: { label?: string }) {
  const { tx } = useI18n()
  return (
    <div role="status" className="flex items-center justify-center gap-2 py-16 text-ink-3">
      <Loader2 className="size-5 animate-spin" aria-hidden />
      <span className="text-sm">{label ?? tx('Loading…', 'กำลังโหลด…')}</span>
    </div>
  )
}

export function ErrorNote({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { tx } = useI18n()
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-[10px] border-[1.5px] border-danger/30 bg-coral-soft/60 px-4 py-3 text-sm text-ink">
      <AlertCircle className="size-4 shrink-0 text-danger" aria-hidden />
      <span className="flex-1">{message}</span>
      {onRetry && <Button size="sm" variant="secondary" onClick={onRetry}>{tx('Try again', 'ลองอีกครั้ง')}</Button>}
    </div>
  )
}

export function Empty({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-card border-[1.5px] border-dashed border-line px-6 py-10">
      <VennMark className="h-8 w-12" />
      <h3 className="text-xl font-bold">{title}</h3>
      {body && <p className="max-w-prose text-ink-2">{body}</p>}
      {action}
    </div>
  )
}

export function Avatar({ path, name, size = 40, className }: { path?: string | null; name: string; size?: number; className?: string }) {
  const url = publicFileUrl('avatars', path)
  const initials = name.replace(/\(.*?\)/g, '').trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase()
  const hue = [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % 4
  const tones = ['bg-lime text-ink', 'bg-violet text-paper', 'bg-coral text-ink', 'bg-sky text-ink'][hue]
  return url ? (
    <img src={url} alt="" width={size} height={size} loading="lazy"
      className={clsx('shrink-0 rounded-full object-cover', className)} style={{ width: size, height: size }} />
  ) : (
    <span aria-hidden className={clsx('inline-flex shrink-0 items-center justify-center rounded-full font-display font-bold', tones, className)}
      style={{ width: size, height: size, fontSize: size * 0.38 }}>{initials || '?'}</span>
  )
}

export function Badge({ children, tone = 'neutral', className }: { children: ReactNode; tone?: 'neutral' | 'violet' | 'lime' | 'coral' | 'sky' | 'demo'; className?: string }) {
  const tones = {
    neutral: 'bg-sand text-ink-2',
    violet: 'bg-violet-soft text-violet-deep',
    lime: 'bg-lime text-ink',
    coral: 'bg-coral-soft text-ink',
    sky: 'bg-sky-soft text-ink',
    demo: 'border border-dashed border-ink-3 text-ink-3 bg-transparent',
  }
  return <span className={clsx('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12.5px] font-semibold', tones[tone], className)}>{children}</span>
}

/** The KBYOU mark: two circles, and the overlap where people meet. */
export function VennMark({ className, animate = false }: { className?: string; animate?: boolean }) {
  const id = useId()
  return (
    <svg viewBox="0 0 48 32" className={className} aria-hidden>
      <defs>
        <clipPath id={`${id}-l`}><circle cx="16" cy="16" r="14" /></clipPath>
      </defs>
      <motion.circle cx="16" cy="16" r="14" fill="#7047EB"
        initial={animate ? { x: -6 } : false} animate={{ x: 0 }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }} />
      <motion.circle cx="32" cy="16" r="14" fill="#DDF77A"
        initial={animate ? { x: 6 } : false} animate={{ x: 0 }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }} />
      <g clipPath={`url(#${id}-l)`}>
        <motion.circle cx="32" cy="16" r="14" fill="#191919"
          initial={animate ? { x: 6 } : false} animate={{ x: 0 }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }} />
      </g>
    </svg>
  )
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={clsx('inline-flex items-center gap-2', className)}>
      <VennMark className="h-6 w-9" />
      <span className="font-display text-[22px] font-extrabold tracking-[-0.04em]">KBYOU</span>
    </span>
  )
}

/** EN / ไทย switch for pages outside the signed-in shell. */
export function LangToggle({ className }: { className?: string }) {
  const { lang, setLang } = useI18n()
  return (
    <div role="radiogroup" aria-label="Language / ภาษา" className={clsx('flex rounded-full border-[1.5px] border-line bg-paper p-0.5 text-[13px] font-semibold', className)}>
      {(['en', 'th'] as const).map((l) => (
        <button key={l} type="button" role="radio" aria-checked={lang === l} onClick={() => setLang(l)} lang={l}
          className={clsx('min-h-9 min-w-11 rounded-full px-2.5', lang === l ? 'bg-ink text-paper' : 'text-ink-2 hover:text-ink')}>
          {l === 'en' ? 'EN' : 'ไทย'}
        </button>
      ))}
    </div>
  )
}

export function PageHeader({ title, sub, action }: { title: string; sub?: ReactNode; action?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[clamp(2rem,5vw,3.25rem)] leading-[1.02] font-extrabold">{title}</h1>
        {sub && <p className="mt-2 max-w-2xl text-[17px] text-ink-2">{sub}</p>}
      </div>
      {action}
    </header>
  )
}
