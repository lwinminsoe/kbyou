import { Link } from 'react-router'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowRight, Search, HeartHandshake, MessagesSquare, Check } from 'lucide-react'
import { Cover } from '../components/Cover'
import { Badge, LangToggle, VennMark, Wordmark } from '../components/ui'
import { useAuth } from '../lib/auth'
import { useI18n } from '../lib/i18n'

const TICKETS = [
  { id: 'l-1', cat: 'language_exchange' as const, title: ['Thai–English coffee exchange', 'จิบกาแฟ แลกเปลี่ยนภาษาไทย–อังกฤษ'], day: ['Fri 11', 'ศ. 11'], rot: -7, x: '-8%', y: '6%' },
  { id: 'l-2', cat: 'sports' as const, title: ['Sunset badminton doubles', 'แบดมินตันคู่ยามเย็น'], day: ['Sat 12', 'ส. 12'], rot: 4, x: '28%', y: '-4%' },
  { id: 'l-3', cat: 'gaming' as const, title: ['Board games & Mario Kart', 'บอร์ดเกมและมาริโอคาร์ท'], day: ['Sun 13', 'อา. 13'], rot: -2, x: '12%', y: '44%' },
]

export default function Landing() {
  const { session } = useAuth()
  const { tx, lang } = useI18n()
  const reduce = useReducedMotion()
  const cta = session ? '/app' : '/auth'
  const ease = [0.16, 1, 0.3, 1] as const

  const steps = [
    { icon: Search, color: 'bg-lime', title: tx('Discover', 'ค้นพบ'), body: tx('Activities picked for your interests, languages and free time — with the reason we picked each one. Today, tomorrow, this week.', 'กิจกรรมที่เลือกตามความสนใจ ภาษา และเวลาว่างของคุณ พร้อมบอกเหตุผลที่เลือก ทั้งวันนี้ พรุ่งนี้ และสัปดาห์นี้') },
    { icon: HeartHandshake, color: 'bg-violet text-paper', title: tx('Connect', 'เชื่อมต่อ'), body: tx('Buddy suggestions explain what you share. Both people say yes before a connection exists. Ask to be matched with someone going to the same activity.', 'คำแนะนำบัดดี้บอกว่าคุณมีอะไรเหมือนกัน ต้องตอบตกลงทั้งสองฝ่ายจึงจะเป็นบัดดี้กัน และขอให้จับคู่กับคนที่ไปกิจกรรมเดียวกันได้') },
    { icon: MessagesSquare, color: 'bg-coral', title: tx('Join', 'เข้าร่วม'), body: tx('Ask to join; the organizer approves. Only then does the group chat open — so you know who you’ll meet before you arrive.', 'ขอเข้าร่วม แล้วผู้จัดอนุมัติ จากนั้นแชทกลุ่มจึงเปิด — คุณจะรู้ว่าจะเจอใครก่อนไปถึง') },
  ]
  const trust = [
    tx('Student IDs stay private — never on profiles, search, chat or buddy matching.', 'รหัสนักศึกษาเป็นความลับ ไม่แสดงในโปรไฟล์ การค้นหา แชท หรือการจับคู่บัดดี้'),
    tx('Organizer approval for every participant; official university approval is a separate, moderator-only status.', 'ผู้จัดอนุมัติผู้เข้าร่วมทุกคน ส่วนการอนุมัติจากมหาวิทยาลัยเป็นสถานะแยกที่ผู้ดูแลเท่านั้นกำหนดได้'),
    tx('Group chats and shared files are visible only to approved members.', 'แชทกลุ่มและไฟล์ที่แชร์ เห็นได้เฉพาะสมาชิกที่ได้รับอนุมัติ'),
    tx('Block and report anywhere. Human moderators review every report.', 'บล็อกและรายงานได้ทุกที่ ผู้ดูแลที่เป็นคนจริงตรวจสอบทุกรายงาน'),
    tx('MBTI and star signs are optional icebreakers — never used to match you.', 'MBTI และราศีเป็นเรื่องชวนคุยที่ไม่บังคับ — ไม่เคยใช้จับคู่คุณ'),
  ]

  return (
    <div className="overflow-x-clip">
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-5 md:px-8">
        <Wordmark />
        <nav className="flex items-center gap-2">
          <LangToggle className="hidden sm:flex" />
          {!session && <Link to="/auth" className="min-h-11 rounded-full px-4 py-2.5 font-semibold text-ink-2 hover:text-ink">{tx('Sign in', 'เข้าสู่ระบบ')}</Link>}
          <Link to={cta} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 font-semibold text-paper hover:bg-violet-deep">
            {session ? tx('Open KBYOU', 'เปิด KBYOU') : tx('Get started', 'เริ่มใช้งาน')}
          </Link>
        </nav>
      </header>

      <main>
        <section className="mx-auto grid max-w-7xl items-center gap-10 px-5 pt-8 pb-20 md:px-8 lg:grid-cols-[1.1fr_1fr] lg:pt-16 lg:pb-28">
          <div>
            <LangToggle className="mb-6 w-fit sm:hidden" />
            <motion.h1 initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease }}
              className="text-[clamp(3.25rem,9vw,6rem)] leading-[0.92] font-extrabold tracking-[-0.04em]">
              {lang === 'th' ? <>มากกว่า<br />เพื่อนร่วมชั้น</> : 'More than classmates.'}
            </motion.h1>
            <motion.p initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.1, ease }}
              className="mt-6 max-w-[34ch] text-xl leading-relaxed text-ink-2">
              {tx('KBYOU — Keep Bonding With You — turns “that sounds fun” into actually going: find an activity at KBU, someone to go with, and a group that’s expecting you.',
                'KBYOU — Keep Bonding With You — เปลี่ยนจาก “น่าสนุกนะ” เป็นการไปจริง: หากิจกรรมใน ม.เกษมบัณฑิต หาเพื่อนไปด้วย และกลุ่มที่รอคุณอยู่')}
            </motion.p>
            <motion.div initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25 }} className="mt-9 flex flex-wrap items-center gap-3">
              <Link to={cta} className="group inline-flex min-h-14 items-center gap-2 rounded-full bg-violet px-7 text-lg font-semibold text-paper hover:bg-violet-deep">
                {tx('Find your people', 'หาเพื่อนของคุณ')} <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" aria-hidden />
              </Link>
              <span className="text-sm text-ink-3">{tx('For KBU students, teachers and staff · Thai & English', 'สำหรับนักศึกษา อาจารย์ และบุคลากร ม.เกษมบัณฑิต · ไทยและอังกฤษ')}</span>
            </motion.div>
          </div>

          <div className="relative mx-auto aspect-square w-full max-w-[520px]" aria-label={tx('Example activities', 'ตัวอย่างกิจกรรม')} role="img">
            <VennMark animate className="absolute top-1/2 left-1/2 h-[60%] w-[90%] -translate-x-1/2 -translate-y-1/2 opacity-[0.12]" />
            {TICKETS.map((t, i) => (
              <motion.div key={t.id} className="absolute w-[62%] overflow-hidden rounded-card border-[1.5px] border-ink bg-paper shadow-lift"
                style={{ left: t.x, top: t.y }}
                initial={reduce ? false : { opacity: 0, y: 40, rotate: 0 }} animate={{ opacity: 1, y: 0, rotate: t.rot }}
                transition={{ delay: 0.2 + i * 0.12, duration: 0.8, ease }}>
                <div className="aspect-[16/9]"><Cover id={t.id} category={t.cat} /></div>
                <div className="flex items-center justify-between gap-2 border-t-[1.5px] border-dashed border-line px-3.5 py-2.5">
                  <span className="truncate font-display text-[15px] font-bold">{tx(t.title[0], t.title[1])}</span>
                  <span className="shrink-0 text-[13px] font-semibold text-ink-3">{tx(t.day[0], t.day[1])}</span>
                </div>
              </motion.div>
            ))}
            <span className="absolute right-0 bottom-0"><Badge tone="demo">{tx('Example activities', 'ตัวอย่างกิจกรรม')}</Badge></span>
          </div>
        </section>

        <section className="bg-ink text-paper">
          <div className="mx-auto grid max-w-7xl gap-10 px-5 py-20 md:px-8 lg:grid-cols-[1fr_1.2fr] lg:py-28">
            <h2 className="text-[clamp(2.25rem,5vw,3.75rem)] leading-[0.98] font-extrabold">{tx('The activities exist. Going alone is the hard part.', 'กิจกรรมมีอยู่แล้ว ที่ยากคือการไปคนเดียว')}</h2>
            <div className="flex flex-col gap-5 text-lg leading-relaxed text-paper/80">
              <p>{tx('Students tend to stay inside their own faculty, year and friend group. Activity news is spread across different chats and pages. And for many — especially international students — turning up alone, unsure of the language, is enough to stay home.',
                'นักศึกษามักอยู่แต่ในคณะ ชั้นปี และกลุ่มเพื่อนของตัวเอง ข่าวกิจกรรมกระจายอยู่ตามแชทและเพจต่างๆ และสำหรับหลายคน — โดยเฉพาะนักศึกษาต่างชาติ — การไปคนเดียวโดยไม่มั่นใจเรื่องภาษา ก็พอจะทำให้เลือกอยู่บ้าน')}</p>
              <p className="text-base text-paper/60">{tx('These are our team’s observations and early research, not survey results. We’d rather test KBYOU with real KBU students than invent numbers.',
                'นี่คือข้อสังเกตและการศึกษาเบื้องต้นของทีม ไม่ใช่ผลสำรวจ เราขอทดสอบ KBYOU กับนักศึกษาจริงมากกว่าสร้างตัวเลขขึ้นมาเอง')}</p>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 py-20 md:px-8 lg:py-28">
          <h2 className="max-w-2xl text-[clamp(2.25rem,5vw,3.5rem)] leading-none font-extrabold">{tx('Three steps from scrolling to showing up', 'สามขั้นตอน จากแค่เลื่อนดู สู่การไปจริง')}</h2>
          <ol className="mt-14 grid gap-6 md:grid-cols-3">
            {steps.map((s, i) => (
              <li key={i} className="flex flex-col gap-4 rounded-card border-[1.5px] border-ink bg-paper p-6">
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

        <section className="border-y border-line bg-paper">
          <div className="mx-auto grid max-w-7xl gap-10 px-5 py-16 md:px-8 lg:grid-cols-2">
            <h2 className="text-3xl leading-tight font-extrabold md:text-4xl">{tx('Built to feel safe enough to say yes', 'ออกแบบให้ปลอดภัยพอที่จะตอบตกลง')}</h2>
            <ul className="flex flex-col gap-3 text-[17px]">
              {trust.map((x) => <li key={x} className="flex gap-3"><Check className="mt-1 size-5 shrink-0 text-violet" aria-hidden />{x}</li>)}
            </ul>
          </div>
        </section>

        <section className="mx-auto flex max-w-7xl flex-col items-start gap-6 px-5 py-20 md:px-8 lg:py-28">
          <VennMark className="h-16 w-24" />
          <h2 className="text-[clamp(2.5rem,6vw,4.5rem)] leading-[0.95] font-extrabold">{tx('Life at KBU is better in the overlap.', 'ชีวิตใน ม.เกษมบัณฑิต ดีกว่าเมื่อได้มาเจอกัน')}</h2>
          <Link to={cta} className="inline-flex min-h-14 items-center gap-2 rounded-full bg-ink px-7 text-lg font-semibold text-paper hover:bg-violet-deep">
            {session ? tx('Open KBYOU', 'เปิด KBYOU') : tx('Create your account', 'สร้างบัญชีของคุณ')} <ArrowRight className="size-5" aria-hidden />
          </Link>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-8 text-[13px] text-ink-3 md:px-8">
          <p>{tx('KBYOU by Team Projector X · KBU Hackathon 2026 · Theme: Life at KBU.', 'KBYOU โดยทีม Projector X · KBU Hackathon 2026 · หัวข้อ: Life at KBU')}</p>
          <p>{tx('Club names and venues from the', 'ชื่อชมรมและสถานที่จาก')} <a className="underline" href="https://oia.kbu.ac.th/clubs-activities/" target="_blank" rel="noreferrer">{tx('Office of International Affairs, Kasem Bundit University', 'สำนักวิเทศสัมพันธ์ มหาวิทยาลัยเกษมบัณฑิต')}</a>. {tx('KBYOU is a student project, not an official KBU service. Demo people and activities are synthetic and labelled.', 'KBYOU เป็นโครงการของนักศึกษา ไม่ใช่บริการทางการของมหาวิทยาลัย บุคคลและกิจกรรมตัวอย่างเป็นข้อมูลสมมติและมีป้ายกำกับ')}</p>
        </div>
      </footer>
    </div>
  )
}
