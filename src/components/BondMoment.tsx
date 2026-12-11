import { useEffect, useRef } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Link } from 'react-router'
import { Avatar, Badge } from './ui'
import { languageName, useI18n } from '../lib/i18n'
import type { PersonCard } from '../lib/domain'

/**
 * The signature moment. Shown only after the database confirms a mutual connection.
 * Two circles (you and them) travel toward each other; their overlap fills with lime,
 * and the overlap becomes the list of what you share. Reduced motion: a simple fade.
 */
export function BondMoment({ me, other, onClose }: {
  me: { name: string; avatar: string | null }
  other: PersonCard | null
  onClose: () => void
}) {
  const reduce = useReducedMotion()
  const { t, tx, lang } = useI18n()
  const closeRef = useRef<HTMLButtonElement>(null)
  useEffect(() => { if (other) setTimeout(() => closeRef.current?.focus(), 50) }, [other])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const ease = [0.16, 1, 0.3, 1] as const
  const shared = other ? [
    ...other.shared_categories.map((c) => t(`cat.${c}` as never)),
    ...other.shared_languages.map((l) => languageName(l, lang)),
  ] : []

  return (
    <AnimatePresence>
      {other && (
        <motion.div role="dialog" aria-modal="true" aria-labelledby="bond-title"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/92 p-6 text-paper"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
          <div className="flex w-full max-w-lg flex-col items-center text-center">
            {/* Two half-suns — you and them — travel together and close into one sun. */}
            <div className="relative mb-10 flex h-48 w-48 items-center justify-center" aria-hidden>
              <motion.div data-half="me" className="absolute inset-y-0 left-0 flex w-1/2 items-center justify-center overflow-hidden rounded-l-full bg-brand"
                initial={reduce ? false : { x: -110, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.9, ease }}>
                <Avatar path={me.avatar} name={me.name} size={56} className="translate-x-2 ring-4 ring-ink" />
              </motion.div>
              <motion.div data-half="them" className="absolute inset-y-0 right-0 flex w-1/2 items-center justify-center overflow-hidden rounded-r-full bg-peach"
                initial={reduce ? false : { x: 110, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.9, ease }}>
                <Avatar path={other.avatar_path} name={other.display_name} size={56} className="-translate-x-2 ring-4 ring-ink" />
              </motion.div>
              {/* the seam glows once the halves meet */}
              <motion.span className="absolute inset-y-3 left-1/2 w-[3px] -translate-x-1/2 rounded-full bg-paper"
                initial={reduce ? false : { scaleY: 0, opacity: 0 }} animate={{ scaleY: 1, opacity: 1 }}
                transition={{ delay: reduce ? 0 : 0.85, duration: 0.4, ease }} />
            </div>
            <motion.div initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduce ? 0 : 0.95, duration: 0.5, ease }}>
              <h2 id="bond-title" className="text-[44px] leading-[0.95] font-extrabold sm:text-[56px]">
                {tx(`You and ${other.display_name.replace(/\s*\(.*\)$/, '')} are connected`, `คุณกับ ${other.display_name.replace(/\s*\(.*\)$/, '')} เป็นบัดดี้กันแล้ว`)}
              </h2>
              {shared.length > 0 && (
                <div className="mt-5">
                  <p className="text-paper/70">{tx('What you share', 'สิ่งที่คุณมีร่วมกัน')}</p>
                  <ul className="mt-2 flex flex-wrap justify-center gap-2">
                    {shared.slice(0, 6).map((s) => <li key={s}><Badge tone="brand">{s}</Badge></li>)}
                  </ul>
                </div>
              )}
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Link to="/app" onClick={onClose} className="inline-flex min-h-12 items-center rounded-full bg-brand px-6 font-semibold text-ink hover:bg-paper">
                  {tx('Find something to do together', 'หากิจกรรมทำด้วยกัน')}
                </Link>
                <button ref={closeRef} type="button" onClick={onClose} className="min-h-12 rounded-full border-[1.5px] border-paper/40 px-6 font-semibold hover:bg-paper/10">
                  {tx('Keep browsing', 'ดูต่อ')}
                </button>
              </div>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
