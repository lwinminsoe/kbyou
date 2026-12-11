import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { clsx } from 'clsx'
import { Bell, Compass, CalendarCheck, Plus, HeartHandshake, MessagesSquare, ShieldCheck } from 'lucide-react'
import { Avatar, Wordmark } from './ui'
import { useAuth } from '../lib/auth'
import { useI18n } from '../lib/i18n'
import { supabase } from '../lib/supabase'

function useUnreadCount(userId: string | undefined) {
  const [count, setCount] = useState(0)
  useEffect(() => {
    if (!userId) return
    const load = async () => {
      const { count: c } = await supabase.from('notifications').select('id', { count: 'exact', head: true })
        .eq('user_id', userId).is('read_at', null)
      setCount(c ?? 0)
    }
    load()
    const ch = supabase.channel(`notif-count-${userId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` }, load)
      .subscribe()
    const onRead = () => load()
    window.addEventListener('kbyou:notifications-read', onRead)
    return () => { supabase.removeChannel(ch); window.removeEventListener('kbyou:notifications-read', onRead) }
  }, [userId])
  return count
}

export function AppShell() {
  const { profile, isModerator, session } = useAuth()
  const { t, tx } = useI18n()
  const unread = useUnreadCount(session?.user.id)
  const location = useLocation()

  const nav = [
    { to: '/app', label: t('nav.explore'), icon: Compass, end: true },
    { to: '/app/plans', label: t('nav.plans'), icon: CalendarCheck },
    { to: '/app/create', label: t('nav.create'), icon: Plus, create: true },
    { to: '/app/buddies', label: t('nav.buddies'), icon: HeartHandshake },
    { to: '/app/chats', label: t('nav.chats'), icon: MessagesSquare },
  ]

  return (
    <div className="min-h-dvh pb-28 md:pb-0">
      <a href="#main" className="skip-link">{tx('Skip to content', 'ข้ามไปยังเนื้อหา')}</a>
      <header className="sticky top-0 z-30 border-b border-line/70 bg-ivory/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 md:px-6 lg:gap-6 lg:px-8">
          <Link to="/app" aria-label="KBYOU home"><Wordmark /></Link>
          <nav aria-label={tx('Main', 'เมนูหลัก')} className="hidden min-w-0 flex-1 items-center gap-0.5 md:flex lg:gap-1">
            {nav.filter((n) => !n.create).map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end}
                className={({ isActive }) => clsx('relative rounded-full px-3 py-2 text-[15px] font-medium whitespace-nowrap transition-colors lg:px-4',
                  isActive ? 'text-ink' : 'text-ink-2 hover:text-ink')}>
                {({ isActive }) => (<>
                  {isActive && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full bg-peach" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
                  <span className="relative">{n.label}</span>
                </>)}
              </NavLink>
            ))}
            {isModerator && (
              <NavLink to="/app/moderation" className={({ isActive }) => clsx('flex min-h-10 items-center gap-1.5 rounded-full px-3 py-2 text-[15px] font-medium whitespace-nowrap lg:px-4', isActive ? 'bg-peach text-ink' : 'text-ink-2 hover:text-ink')}>
                <ShieldCheck className="size-4" aria-hidden /><span className="sr-only xl:not-sr-only">{t('nav.moderation')}</span>
              </NavLink>
            )}
          </nav>
          <div className="ml-auto flex shrink-0 items-center gap-1 md:ml-0 lg:gap-2">
            <Link to="/app/create" className="hidden min-h-10 min-w-10 items-center justify-center gap-1.5 rounded-full bg-brand px-3 text-[15px] font-semibold whitespace-nowrap text-ink transition-colors hover:bg-brand-light md:inline-flex lg:px-4">
              <Plus className="size-4" aria-hidden /><span className="sr-only lg:not-sr-only">{t('nav.create')}</span>
            </Link>
            <Link to="/app/notifications" aria-label={`${t('nav.notifications')}${unread ? tx(`, ${unread} unread`, ` ยังไม่อ่าน ${unread} รายการ`) : ''}`}
              className="relative inline-flex size-11 items-center justify-center rounded-full text-ink-2 hover:bg-sand hover:text-ink">
              <Bell className="size-5" aria-hidden />
              <AnimatePresence>
                {unread > 0 && (
                  <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}
                    className="absolute top-1.5 right-1.5 flex min-w-5 items-center justify-center rounded-full bg-brand px-1 text-[11px] leading-5 font-bold text-ink tabular">
                    {unread > 9 ? '9+' : unread}
                  </motion.span>
                )}
              </AnimatePresence>
            </Link>
            <Link to="/app/profile" aria-label={t('nav.profile')} className="rounded-full p-0.5 hover:ring-2 hover:ring-line">
              <Avatar path={profile?.avatar_path} name={profile?.display_name ?? '?'} size={36} />
            </Link>
          </div>
        </div>
      </header>

      <main id="main" tabIndex={-1} className="mx-auto max-w-7xl px-4 pt-6 pb-16 focus:outline-none md:px-8 md:pt-10">
        {/* Enter-only page transition. An exit animation (AnimatePresence mode="wait") rendered the NEW route inside
            the leaving wrapper and could stall at opacity 0, leaving a blank page in production builds. */}
        <motion.div key={location.pathname.split('/').slice(0, 3).join('/')}
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}>
          <Outlet />
        </motion.div>
      </main>

      {/* Mobile tab bar */}
      <nav aria-label={tx('Main', 'เมนูหลัก')} className="fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-30 rounded-[22px] bg-ink shadow-[0_18px_40px_-16px_rgb(24_24_24/0.6)] md:hidden">
        <ul className="mx-auto flex max-w-md items-stretch justify-between px-1.5">
          {nav.map((n) => (
            <li key={n.to} className="flex-1">
              <NavLink to={n.to} end={n.end}
                className={({ isActive }) => clsx('flex min-h-[60px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold',
                  isActive ? 'text-brand' : 'text-paper/80')}>
                {({ isActive }) => n.create ? (
                  <span className="flex size-12 items-center justify-center rounded-full bg-brand text-ink"><n.icon className="size-5" aria-hidden /><span className="sr-only">{n.label}</span></span>
                ) : (<>
                  <n.icon className="size-5" aria-hidden strokeWidth={isActive ? 2.4 : 1.9} />
                  {n.label}
                </>)}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
