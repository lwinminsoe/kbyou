import { Link } from 'react-router'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowRight, Check } from 'lucide-react'
import { Cover } from '../components/Cover'
import { Badge, LangToggle, SunMark, Wordmark } from '../components/ui'
import { useAuth } from '../lib/auth'
import { useI18n } from '../lib/i18n'

const TICKETS = [
  { id: 'l-1', cat: 'language_exchange' as const, title: ['Thai–English coffee exchange', 'จิบกาแฟ แลกภาษาไทย–อังกฤษ'], day: ['Fri 11', 'ศ. 11'], rot: -6, x: '2%', y: '4%' },
  { id: 'l-2', cat: 'music' as const, title: ['Open jam night', 'คืนดนตรีแจม'], day: ['Mon 14', 'จ. 14'], rot: 5, x: '44%', y: '0%' },
  { id: 'l-3', cat: 'sports' as const, title: ['Sunset badminton doubles', 'แบดมินตันคู่ยามเย็น'], day: ['Sat 12', 'ส. 12'], rot: -2, x: '22%', y: '34%' },
]

export default function Landing() {
  const { session } = useAuth()
  const { tx, lang } = useI18n()
  const reduce = useReducedMotion()
  const cta = session ? '/app' : '/auth'
  const ease = [0.16, 1, 0.3, 1] as const

  const steps = [
    { title: tx('Discover', 'ค้นพบ'), body: tx('Activities picked for your interests, languages and free time — with the reason we picked each one.', 'กิจกรรมที่เลือกตามความสนใจ ภาษา และเวลาว่างของคุณ พร้อมบอกเหตุผลที่เลือก') },
    { title: tx('Connect', 'เชื่อมต่อ'), body: tx('Buddy suggestions explain what you share. Both people say yes before a connection exists — or match with someone going to the same activity.', 'คำแนะนำบัดดี้บอกว่าคุณมีอะไรเหมือนกัน ต้องตอบตกลงทั้งสองฝ่าย หรือจับคู่กับคนที่ไปกิจกรรมเดียวกัน') },
    { title: tx('Join', 'เข้าร่วม'), body: tx('Ask to join and the organizer approves. Only then does the group chat open, so you know who you’ll meet.', 'ขอเข้าร่วม ผู้จัดอนุมัติ แล้วแชทกลุ่มจึงเปิด คุณจะรู้ว่าจะเจอใครก่อนไปถึง') },
  ]
  const trust = [
    tx('Student IDs stay private — never on profiles, search, chat or buddy matching.', 'รหัสนักศึกษาเป็นความลับ ไม่แสดงในโปรไฟล์ การค้นหา แชท หรือการจับคู่บัดดี้'),
    tx('Organizers approve every participant. Official university approval is a separate status only moderators set.', 'ผู้จัดอนุมัติผู้เข้าร่วมทุกคน การอนุมัติจากมหาวิทยาลัยเป็นสถานะแยกที่ผู้ดูแลเท่านั้นกำหนด'),
    tx('Group chats and shared files are visible only to approved members.', 'แชทกลุ่มและไฟล์ เห็นได้เฉพาะสมาชิกที่ได้รับอนุมัติ'),
    tx('Block and report anywhere. People, not algorithms, review every report.', 'บล็อกและรายงานได้ทุกที่ ทุกรายงานตรวจสอบโดยคน ไม่ใช่อัลกอริทึม'),
    tx('MBTI and star signs are optional icebreakers — never used to match you.', 'MBTI และราศีเป็นเรื่องชวนคุยที่ไม่บังคับ ไม่เคยใช้จับคู่คุณ'),
  ]

  return (
    <div className="overflow-x-clip">
      {/* Hero: the one bold, orange moment */}
      <section className="relative bg-brand text-ink">
        <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-5 md:px-8">
          <Wordmark onBrand />
          <nav className="flex items-center gap-2">
            <LangToggle className="hidden border-ink/25 sm:flex" />
            {!session && <Link to="/auth" className="min-h-11 rounded-full px-4 py-2.5 font-semibold hover:bg-ink/10">{tx('Sign in', 'เข้าสู่ระบบ')}</Link>}
            <Link to={cta} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 font-semibold text-paper hover:bg-[#2c2622]">
              {session ? tx('Open KBYOU', 'เปิด KBYOU') : tx('Get started', 'เริ่มใช้งาน')}
            </Link>
          </nav>
        </header>

        <div className="relative mx-auto grid max-w-7xl gap-4 px-5 pt-4 md:px-8 lg:grid-cols-[1.15fr_1fr] lg:pt-10">
          <div className="relative z-10 pb-8 lg:pb-24">
            <LangToggle className="mb-6 w-fit border-ink/25 sm:hidden" />
            <motion.h1 initial={reduce ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease }}
              className="text-[clamp(4.25rem,13vw,10.5rem)] leading-[0.84] font-extrabold">
              {lang === 'th' ? <>มากกว่า<br />เพื่อนร่วมชั้น</> : <>More than<br />classmates.</>}
            </motion.h1>
            <motion.p initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.15, ease }}
              className="mt-7 max-w-[36ch] text-[19px] leading-relaxed font-medium">
              {tx('KBYOU — Keep Bonding With You. Find something to do at KBU, someone to go with, and a group that’s expecting you.',
                'KBYOU — Keep Bonding With You หากิจกรรมทำใน ม.เกษมบัณฑิต หาเพื่อนไปด้วย และกลุ่มที่รอคุณอยู่')}
            </motion.p>
            <motion.div initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="mt-9 flex flex-wrap items-center gap-4">
              <Link to={cta} className="group inline-flex min-h-14 items-center gap-2 rounded-full bg-ink px-7 text-lg font-semibold text-paper hover:bg-[#2c2622]">
                {tx('Find your people', 'หาเพื่อนของคุณ')} <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" aria-hidden />
              </Link>
              <span className="max-w-[24ch] text-sm font-medium">{tx('For KBU students, teachers and staff. Thai & English.', 'สำหรับนักศึกษา อาจารย์ และบุคลากร ม.เกษมบัณฑิต ไทยและอังกฤษ')}</span>
            </motion.div>
          </div>

          {/* Two half-suns rise over the horizon and join; activity posters sit in front of them. */}
          <div className="relative min-h-[380px] sm:min-h-[460px]" role="img" aria-label={tx('Example activities', 'ตัวอย่างกิจกรรม')}>
            <svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMax meet" className="absolute inset-x-0 bottom-0 h-[82%] w-full" aria-hidden>
              <motion.path d="M200 20 A180 180 0 0 0 20 200 L200 200 Z" fill="#FFDCC6"
                initial={reduce ? false : { x: -46, y: 30 }} animate={{ x: -2, y: 0 }} transition={{ duration: 1.2, ease }} />
              <motion.path d="M200 20 A180 180 0 0 1 380 200 L200 200 Z" fill="#181818"
                initial={reduce ? false : { x: 46, y: 30 }} animate={{ x: 2, y: 0 }} transition={{ duration: 1.2, ease }} />
            </svg>
            {TICKETS.map((t, i) => (
              <motion.div key={t.id} className="absolute w-[54%] max-w-[300px] overflow-hidden rounded-card bg-paper shadow-[0_24px_50px_-24px_rgb(24_24_24/0.55)]"
                style={{ left: t.x, top: t.y }}
                initial={reduce ? false : { opacity: 0, y: 50, rotate: 0 }} animate={{ opacity: 1, y: 0, rotate: t.rot }}
                transition={{ delay: 0.5 + i * 0.12, duration: 0.9, ease }}>
                <div className="aspect-[16/9]"><Cover id={t.id} category={t.cat} size="sm" /></div>
                <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                  <span className="truncate font-poster text-[17px] font-extrabold">{tx(t.title[0], t.title[1])}</span>
                  <span className="shrink-0 text-[12px] font-bold text-brand-deep">{tx(t.day[0], t.day[1])}</span>
                </div>
              </motion.div>
            ))}
            <span className="absolute right-0 bottom-3 z-10"><Badge className="bg-paper text-ink-2">{tx('Example activities', 'ตัวอย่างกิจกรรม')}</Badge></span>
          </div>
        </div>
        <div className="h-[3px] bg-ink" aria-hidden />
      </section>

      <main>
        <section className="mx-auto grid max-w-7xl gap-10 px-5 py-20 md:px-8 lg:grid-cols-[1.1fr_1fr] lg:gap-20 lg:py-32">
          <h2 className="text-[clamp(2.5rem,6vw,4.75rem)] leading-[0.92] font-extrabold">
            {tx('The activities exist. Going alone is the hard part.', 'กิจกรรมมีอยู่แล้ว ที่ยากคือการไปคนเดียว')}
          </h2>
          <div className="flex flex-col gap-5 text-lg leading-relaxed text-ink-2 lg:pt-4">
            <p>{tx('Students tend to stay inside their own faculty, year and friend group. Activity news is spread across different chats and pages. And for many — especially international students — turning up alone, unsure of the language, is enough to stay home.',
              'นักศึกษามักอยู่แต่ในคณะ ชั้นปี และกลุ่มเพื่อนของตัวเอง ข่าวกิจกรรมกระจายอยู่ตามแชทและเพจต่างๆ และสำหรับหลายคน — โดยเฉพาะนักศึกษาต่างชาติ — การไปคนเดียวโดยไม่มั่นใจเรื่องภาษา ก็พอจะทำให้เลือกอยู่บ้าน')}</p>
            <p className="text-base text-ink-3">{tx('These are our team’s observations and early research, not survey results. We’d rather test KBYOU with real KBU students than invent numbers.',
              'นี่คือข้อสังเกตและการศึกษาเบื้องต้นของทีม ไม่ใช่ผลสำรวจ เราขอทดสอบ KBYOU กับนักศึกษาจริงมากกว่าสร้างตัวเลขขึ้นมาเอง')}</p>
          </div>
        </section>

        {/* Discover → Connect → Join is a real sequence, so it is numbered */}
        <section className="border-y border-line bg-paper">
          <ol className="mx-auto grid max-w-7xl md:grid-cols-3">
            {steps.map((s, i) => (
              <li key={i} className="flex flex-col gap-3 border-line px-5 py-12 not-first:border-t md:px-8 md:py-16 md:not-first:border-t-0 md:not-first:border-l">
                <span className="font-poster text-[88px] leading-[0.8] font-extrabold text-brand" aria-hidden>{i + 1}</span>
                <h3 className="font-poster text-[40px] leading-none font-extrabold">{s.title}</h3>
                <p className="max-w-[34ch] text-[17px] leading-relaxed text-ink-2">{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="bg-ink text-paper">
          <div className="mx-auto grid max-w-7xl gap-10 px-5 py-20 md:px-8 lg:grid-cols-[1fr_1.2fr] lg:py-28">
            <h2 className="text-[clamp(2.25rem,5vw,3.75rem)] leading-[0.95] font-extrabold">{tx('Built to feel safe enough to say yes.', 'ออกแบบให้ปลอดภัยพอที่จะตอบตกลง')}</h2>
            <ul className="flex flex-col divide-y divide-paper/15 text-[17px]">
              {trust.map((x) => <li key={x} className="flex gap-3 py-3.5"><Check className="mt-1 size-5 shrink-0 text-brand" aria-hidden /><span className="text-paper/90">{x}</span></li>)}
            </ul>
          </div>
        </section>

        <section className="mx-auto flex max-w-7xl flex-col items-start gap-7 px-5 py-20 md:px-8 lg:py-32">
          <SunMark animate className="h-20 w-20" />
          <h2 className="max-w-4xl text-[clamp(2.75rem,7vw,5.5rem)] leading-[0.9] font-extrabold">{tx('Life at KBU is better when you show up together.', 'ชีวิตใน ม.เกษมบัณฑิต ดีกว่าเมื่อได้ไปด้วยกัน')}</h2>
          <Link to={cta} className="inline-flex min-h-14 items-center gap-2 rounded-full bg-brand px-7 text-lg font-semibold text-ink hover:bg-brand-light">
            {session ? tx('Open KBYOU', 'เปิด KBYOU') : tx('Create your account', 'สร้างบัญชีของคุณ')} <ArrowRight className="size-5" aria-hidden />
          </Link>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-8 text-[13px] text-ink-3 md:px-8">
          <p>{tx('KBYOU by Team Projector X · KBU Hackathon 2026 · Theme: Life at KBU.', 'KBYOU โดยทีม Projector X · KBU Hackathon 2026 · หัวข้อ: Life at KBU')}</p>
          <p>{tx('Club names and venues from the', 'ชื่อชมรมและสถานที่จาก')} <a className="underline" href="https://oia.kbu.ac.th/clubs-activities/" target="_blank" rel="noreferrer">{tx('Office of International Affairs, Kasem Bundit University', 'สำนักวิเทศสัมพันธ์ มหาวิทยาลัยเกษมบัณฑิต')}</a>. {tx('KBYOU is a student project, not an official KBU service; its colours are our own design, not official university brand codes. Demo people and activities are synthetic and labelled.', 'KBYOU เป็นโครงการของนักศึกษา ไม่ใช่บริการทางการของมหาวิทยาลัย สีเป็นการออกแบบของทีม ไม่ใช่รหัสสีทางการของมหาวิทยาลัย บุคคลและกิจกรรมตัวอย่างเป็นข้อมูลสมมติและมีป้ายกำกับ')}</p>
        </div>
      </footer>
    </div>
  )
}
