import { Link } from 'react-router'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowRight, Search, HeartHandshake, MessagesSquare, Check } from 'lucide-react'
import { Cover } from '../components/Cover'
import { Badge, VennMark, Wordmark } from '../components/ui'
import { useAuth } from '../lib/auth'

const TICKETS = [
  { id: 'l-1', cat: 'language_exchange' as const, title: 'Thai–English coffee exchange', day: 'Fri 11', rot: -7, x: '-8%', y: '6%' },
  { id: 'l-2', cat: 'sports' as const, title: 'Sunset badminton doubles', day: 'Sat 12', rot: 4, x: '28%', y: '-4%' },
  { id: 'l-3', cat: 'gaming' as const, title: 'Board games & Mario Kart', day: 'Sun 13', rot: -2, x: '12%', y: '44%' },
]

export default function Landing() {
  const { session } = useAuth()
  const reduce = useReducedMotion()
  const cta = session ? '/app' : '/auth'
  const ease = [0.16, 1, 0.3, 1] as const

  return (
    <div className="overflow-x-clip">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 md:px-8">
        <Wordmark />
        <nav className="flex items-center gap-2">
          {!session && <Link to="/auth" className="min-h-11 rounded-full px-4 py-2.5 font-semibold text-ink-2 hover:text-ink">Sign in</Link>}
          <Link to={cta} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 font-semibold text-paper hover:bg-violet-deep">
            {session ? 'Open KBYOU' : 'Get started'}
          </Link>
        </nav>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto grid max-w-7xl items-center gap-10 px-5 pt-8 pb-20 md:px-8 lg:grid-cols-[1.1fr_1fr] lg:pt-16 lg:pb-28">
          <div>
            <motion.h1 initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease }}
              className="text-[clamp(3.25rem,9vw,6rem)] leading-[0.92] font-extrabold tracking-[-0.04em]">
              More than classmates.
            </motion.h1>
            <motion.p initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.1, ease }}
              className="mt-6 max-w-[34ch] text-xl leading-relaxed text-ink-2">
              KBYOU — Keep Bonding With You — turns “that sounds fun” into actually going: find an activity at KBU, someone to go with, and a group that’s expecting you.
            </motion.p>
            <motion.div initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25 }} className="mt-9 flex flex-wrap items-center gap-3">
              <Link to={cta} className="group inline-flex min-h-14 items-center gap-2 rounded-full bg-violet px-7 text-lg font-semibold text-paper hover:bg-violet-deep">
                Find your people <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" aria-hidden />
              </Link>
              <span className="text-sm text-ink-3">For KBU students, teachers and staff · Thai & English</span>
            </motion.div>
          </div>

          {/* Fanned activity tickets: original cover art, labelled as examples */}
          <div className="relative mx-auto aspect-square w-full max-w-[520px]" aria-label="Example activities" role="img">
            <VennMark animate className="absolute top-1/2 left-1/2 h-[60%] w-[90%] -translate-x-1/2 -translate-y-1/2 opacity-[0.12]" />
            {TICKETS.map((t, i) => (
              <motion.div key={t.id} className="absolute w-[62%] overflow-hidden rounded-card border-[1.5px] border-ink bg-paper shadow-lift"
                style={{ left: t.x, top: t.y }}
                initial={reduce ? false : { opacity: 0, y: 40, rotate: 0 }} animate={{ opacity: 1, y: 0, rotate: t.rot }}
                transition={{ delay: 0.2 + i * 0.12, duration: 0.8, ease }}>
                <div className="aspect-[16/9]"><Cover id={t.id} category={t.cat} /></div>
                <div className="flex items-center justify-between gap-2 border-t-[1.5px] border-dashed border-line px-3.5 py-2.5">
                  <span className="truncate font-display text-[15px] font-bold">{t.title}</span>
                  <span className="shrink-0 text-[13px] font-semibold text-ink-3">{t.day}</span>
                </div>
              </motion.div>
            ))}
            <span className="absolute right-0 bottom-0"><Badge tone="demo">Example activities</Badge></span>
          </div>
        </section>

        {/* Problem */}
        <section className="bg-ink text-paper">
          <div className="mx-auto grid max-w-7xl gap-10 px-5 py-20 md:px-8 lg:grid-cols-[1fr_1.2fr] lg:py-28">
            <h2 className="text-[clamp(2.25rem,5vw,3.75rem)] leading-[0.98] font-extrabold">The activities exist. Going alone is the hard part.</h2>
            <div className="flex flex-col gap-5 text-lg leading-relaxed text-paper/80">
              <p>Students tend to stay inside their own faculty, year and friend group. Activity news is spread across different chats and pages. And for many — especially international students — turning up alone, unsure of the language, is enough to stay home.</p>
              <p className="text-base text-paper/60">These are our team’s observations and early research, not survey results. We’d rather test KBYOU with real KBU students than invent numbers.</p>
            </div>
          </div>
        </section>

        {/* Discover → Connect → Join: a real sequence, so it is numbered */}
        <section className="mx-auto max-w-7xl px-5 py-20 md:px-8 lg:py-28">
          <h2 className="max-w-2xl text-[clamp(2.25rem,5vw,3.5rem)] leading-none font-extrabold">Three steps from scrolling to showing up</h2>
          <ol className="mt-14 grid gap-6 md:grid-cols-3">
            {[
              { icon: Search, color: 'bg-lime', title: 'Discover', body: 'Activities picked for your interests, languages and free time — with the reason we picked each one. Today, tomorrow, this week.' },
              { icon: HeartHandshake, color: 'bg-violet text-paper', title: 'Connect', body: 'Buddy suggestions explain what you share. Both people say yes before a connection exists. Ask to be matched with someone going to the same activity.' },
              { icon: MessagesSquare, color: 'bg-coral', title: 'Join', body: 'Ask to join; the organizer approves. Only then does the group chat open — so you know who you’ll meet before you arrive.' },
            ].map((s, i) => (
              <li key={s.title} className="flex flex-col gap-4 rounded-card border-[1.5px] border-ink bg-paper p-6">
                <div className="flex items-center justify-between">
                  <span className={`flex size-12 items-center justify-center rounded-full ${s.color}`}><s.icon className="size-6" aria-hidden /></span>
                  <span className="font-display text-5xl font-extrabold text-line tabular" aria-hidden>{i + 1}</span>
                </div>
                <h3 className="text-3xl font-extrabold">{s.title}</h3>
                <p className="text-[17px] leading-relaxed text-ink-2">{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Trust */}
        <section className="border-y border-line bg-paper">
          <div className="mx-auto grid max-w-7xl gap-10 px-5 py-16 md:px-8 lg:grid-cols-2">
            <h2 className="text-3xl leading-tight font-extrabold md:text-4xl">Built to feel safe enough to say yes</h2>
            <ul className="flex flex-col gap-3 text-[17px]">
              {[
                'Student IDs stay private — never on profiles, search, chat or buddy matching.',
                'Organizer approval for every participant; official university approval is a separate, moderator-only status.',
                'Group chats and shared files are visible only to approved members.',
                'Block and report anywhere. Human moderators review every report.',
                'MBTI and star signs are optional icebreakers — never used to match you.',
              ].map((x) => <li key={x} className="flex gap-3"><Check className="mt-1 size-5 shrink-0 text-violet" aria-hidden />{x}</li>)}
            </ul>
          </div>
        </section>

        <section className="mx-auto flex max-w-7xl flex-col items-start gap-6 px-5 py-20 md:px-8 lg:py-28">
          <VennMark className="h-16 w-24" />
          <h2 className="text-[clamp(2.5rem,6vw,4.5rem)] leading-[0.95] font-extrabold">Life at KBU is better in the overlap.</h2>
          <Link to={cta} className="inline-flex min-h-14 items-center gap-2 rounded-full bg-ink px-7 text-lg font-semibold text-paper hover:bg-violet-deep">
            {session ? 'Open KBYOU' : 'Create your account'} <ArrowRight className="size-5" aria-hidden />
          </Link>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-8 text-[13px] text-ink-3 md:px-8">
          <p>KBYOU by Team Projector X · KBU Hackathon 2026 · Theme: Life at KBU.</p>
          <p>Club names and venues from the <a className="underline" href="https://oia.kbu.ac.th/clubs-activities/" target="_blank" rel="noreferrer">Office of International Affairs, Kasem Bundit University</a>. KBYOU is a student project, not an official KBU service. Demo people and activities are synthetic and labelled.</p>
        </div>
      </footer>
    </div>
  )
}
