import { Link } from 'react-router'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowRight, Check } from 'lucide-react'
import { LangToggle, SunMark, Wordmark } from '../components/ui'
import { PHOTOS } from '../lib/photos'
import { PhotoImg } from '../components/Cover'
import { useAuth } from '../lib/auth'
import { useI18n } from '../lib/i18n'

export default function Landing() {
  const { session } = useAuth()
  const { tx, lang } = useI18n()
  const reduce = useReducedMotion()
  const cta = session ? '/app' : '/auth?mode=signup'
  const ease = [0.16, 1, 0.3, 1] as const

  const steps = [
    { title: tx('Discover', 'ค้นพบ'), body: tx('Activities picked for your interests, languages and free time — with the reason we picked each one.', 'กิจกรรมที่เลือกตามความสนใจ ภาษา และเวลาว่างของคุณ พร้อมบอกเหตุผลที่เลือก') },
    { title: tx('Connect', 'เชื่อมต่อ'), body: tx('Buddy suggestions explain what you share. Both people say yes before a connection exists — or match with someone going to the same activity.', 'คำแนะนำบัดดี้บอกว่าคุณมีอะไรเหมือนกัน ต้องตอบตกลงทั้งสองฝ่าย หรือจับคู่กับคนที่ไปกิจกรรมเดียวกัน') },
    { title: tx('Join', 'เข้าร่วม'), body: tx('Ask to join and the organizer approves — so every group is people who chose to be there.', 'ขอเข้าร่วมแล้วผู้จัดอนุมัติ ทุกกลุ่มจึงเป็นคนที่ตั้งใจมาด้วยกัน') },
    { title: tx('Communicate', 'พูดคุย'), body: tx('A private group chat opens once you’re in. Say hi, share the map, agree where to meet.', 'แชทกลุ่มส่วนตัวเปิดเมื่อคุณได้รับอนุมัติ ทักทาย แชร์แผนที่ นัดจุดเจอกัน') },
    { title: tx('Participate', 'ไปร่วมจริง'), body: tx('Show up knowing who you’ll meet. The plan stays in My plans, with reminders when things change.', 'ไปถึงโดยรู้ว่าจะเจอใคร แผนอยู่ใน “แผนของฉัน” พร้อมแจ้งเตือนเมื่อมีการเปลี่ยนแปลง') },
  ]
  // Scroll reveals: one gentle rise, once. MotionConfig reducedMotion="user" turns the movement off.
  const rise = (i = 0) => ({ initial: { opacity: 0, y: 28 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: '-10% 0px' }, transition: { duration: 0.7, delay: i * 0.08, ease } })
  const lines = lang === 'th' ? ['มากกว่า', 'เพื่อนร่วมชั้น'] : ['More than', 'classmates.']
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
      <section className="relative flex flex-col bg-brand text-ink lg:min-h-[min(100svh,920px)]">
        <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-5 py-5 md:px-8">
          <Wordmark onBrand />
          <nav className="flex items-center gap-2">
            <LangToggle className="hidden border-ink/25 sm:flex" />
            {!session && <Link to="/auth" className="min-h-11 rounded-full px-4 py-2.5 font-semibold hover:bg-ink/10">{tx('Sign in', 'เข้าสู่ระบบ')}</Link>}
            <Link to={cta} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 font-semibold text-paper hover:bg-[#2c2622]">
              {session ? tx('Open KBYOU', 'เปิด KBYOU') : tx('Get started', 'เริ่มใช้งาน')}
            </Link>
          </nav>
        </header>

        <div className="relative mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 gap-4 px-5 pt-4 md:px-8 lg:grid-cols-[1.15fr_1fr] lg:items-end lg:pt-6">
          <div className="relative z-10 pb-8 lg:self-center lg:pb-16">
            <LangToggle className="mb-6 w-fit border-ink/25 sm:hidden" />
            <h1 className="text-[clamp(3.75rem,13vw,10.5rem)] leading-[0.84] font-extrabold" aria-label={lines.join(' ')}>
              {lines.map((l, i) => (
                // Each line rises out of its own mask, one after the other.
                <span key={l} className="block overflow-hidden pb-[0.06em]" aria-hidden>
                  <motion.span className="block" initial={reduce ? false : { y: '105%' }} animate={{ y: 0 }} transition={{ duration: 0.9, delay: 0.1 + i * 0.12, ease }}>{l}</motion.span>
                </span>
              ))}
            </h1>
            <motion.p initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.4, ease }}
              className="mt-7 max-w-[36ch] text-[19px] leading-relaxed font-medium">
              {tx('Discover activities. Meet your people. Make university life yours.', 'ค้นพบกิจกรรม เจอเพื่อนที่ใช่ ทำให้ชีวิตมหาวิทยาลัยเป็นของคุณ')}
            </motion.p>
            <motion.div initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.55, ease }} className="mt-9 flex flex-wrap items-center gap-4">
              <Link to={cta} className="group inline-flex min-h-14 items-center gap-2 rounded-full bg-ink px-7 text-lg font-semibold text-paper hover:bg-[#2c2622]">
                {tx('Find your people', 'หาเพื่อนของคุณ')} <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" aria-hidden />
              </Link>
              <span className="max-w-[24ch] text-sm font-medium">{tx('For KBU students, teachers and staff. Thai & English.', 'สำหรับนักศึกษา อาจารย์ และบุคลากร ม.เกษมบัณฑิต ไทยและอังกฤษ')}</span>
            </motion.div>
          </div>

          {/* Photography framed in brand shapes: an arch (the rising sun) and a circle meeting it. */}
          <div className="relative min-h-[420px] sm:min-h-[520px] lg:h-full lg:min-h-[600px]" aria-hidden>
            <motion.div className="absolute bottom-0 left-[4%] h-[92%] w-[62%] overflow-hidden rounded-t-[999px] bg-ink"
              initial={reduce ? false : { y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 1, ease }}>
              <PhotoImg photo={PHOTOS.study} sizes="(min-width:1024px) 30vw, 60vw" eager />
            </motion.div>
            <motion.div className="absolute right-[2%] bottom-[6%] aspect-square w-[46%] overflow-hidden rounded-full bg-ink ring-[10px] ring-brand"
              initial={reduce ? false : { x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 1, delay: 0.2, ease }}>
              <PhotoImg photo={PHOTOS.jam} sizes="25vw" eager />
            </motion.div>
            <motion.div className="absolute top-[8%] right-[6%] w-[34%] overflow-hidden rounded-[16px] bg-ink ring-[6px] ring-brand"
              initial={reduce ? false : { y: -30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 1, delay: 0.35, ease }}>
              <PhotoImg photo={PHOTOS.badminton} sizes="20vw" eager className="aspect-[4/3]" />
            </motion.div>
          </div>
        </div>
        <div className="h-[3px] bg-ink" aria-hidden />
      </section>

      <main>
        {/* Life at KBU, together — what people actually do */}
        <section className="mx-auto max-w-7xl px-5 pt-20 md:px-8 lg:pt-28" aria-labelledby="strip-h">
          <motion.h2 {...rise()} id="strip-h" className="max-w-3xl text-[clamp(2.5rem,6vw,4.75rem)] leading-[0.92] font-extrabold">{tx('Something for every kind of you.', 'มีกิจกรรมสำหรับคุณทุกแบบ')}</motion.h2>
          <ul className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
            {[
              [PHOTOS.badminton, tx('Sport after class', 'กีฬาหลังเลิกเรียน')],
              [PHOTOS.talk, tx('Language exchange', 'แลกเปลี่ยนภาษา')],
              [PHOTOS.painting, tx('Creative workshops', 'เวิร์กช็อปสร้างสรรค์')],
              [PHOTOS.volunteers, tx('Volunteering', 'จิตอาสา')],
            ].map(([ph, label], i) => (
              <motion.li key={i} {...rise(i)} className={i % 2 ? 'md:mt-12' : ''}>
                <div className="aspect-[3/4] overflow-hidden rounded-[18px] bg-peach">
                  <PhotoImg photo={ph as typeof PHOTOS.study} alt={(ph as typeof PHOTOS.study).alt} sizes="(min-width:768px) 25vw, 50vw" imgClassName="hover:scale-[1.04]" />
                </div>
                <p className="mt-3 font-poster text-[22px] leading-tight font-extrabold">{label as string}</p>
              </motion.li>
            ))}
          </ul>
        </section>
        <section className="mx-auto grid grid-cols-1 max-w-7xl gap-10 px-5 py-20 md:px-8 lg:grid-cols-[1.1fr_1fr] lg:gap-20 lg:py-32">
          <motion.h2 {...rise()} className="text-[clamp(2.5rem,6vw,4.75rem)] leading-[0.92] font-extrabold">
            {tx('The activities exist. Going alone is the hard part.', 'กิจกรรมมีอยู่แล้ว ที่ยากคือการไปคนเดียว')}
          </motion.h2>
          <div className="flex flex-col gap-5 text-lg leading-relaxed text-ink-2 lg:pt-4">
            <p>{tx('Students tend to stay inside their own faculty, year and friend group. Activity news is spread across different chats and pages. And for many — especially international students — turning up alone, unsure of the language, is enough to stay home.',
              'นักศึกษามักอยู่แต่ในคณะ ชั้นปี และกลุ่มเพื่อนของตัวเอง ข่าวกิจกรรมกระจายอยู่ตามแชทและเพจต่างๆ และสำหรับหลายคน — โดยเฉพาะนักศึกษาต่างชาติ — การไปคนเดียวโดยไม่มั่นใจเรื่องภาษา ก็พอจะทำให้เลือกอยู่บ้าน')}</p>
            <p className="text-base text-ink-3">{tx('These are our team’s observations and early research, not survey results. We’d rather test KBYOU with real KBU students than invent numbers.',
              'นี่คือข้อสังเกตและการศึกษาเบื้องต้นของทีม ไม่ใช่ผลสำรวจ เราขอทดสอบ KBYOU กับนักศึกษาจริงมากกว่าสร้างตัวเลขขึ้นมาเอง')}</p>
          </div>
        </section>

        {/* Discover → Connect → Join → Communicate → Participate is a real sequence, so it is numbered */}
        <section className="border-y border-line bg-paper" aria-labelledby="journey-h">
          <h2 id="journey-h" className="sr-only">{tx('How KBYOU works', 'KBYOU ทำงานอย่างไร')}</h2>
          <ol className="mx-auto grid max-w-7xl grid-cols-1 sm:grid-cols-2 lg:grid-cols-5">
            {steps.map((s, i) => (
              <motion.li key={i} {...rise(i)} className="flex flex-col gap-3 border-line px-5 py-10 not-first:border-t sm:even:border-l sm:last:col-span-2 md:px-7 lg:py-14 lg:not-first:border-t-0 lg:not-first:border-l lg:last:col-span-1">
                <span className="font-poster text-[64px] leading-[0.8] font-extrabold text-brand tabular" aria-hidden>{String(i + 1).padStart(2, '0')}</span>
                <h3 className="font-poster text-[30px] leading-none font-extrabold xl:text-[34px]">{s.title}</h3>
                <p className="max-w-[34ch] text-[16px] leading-relaxed text-ink-2">{s.body}</p>
              </motion.li>
            ))}
          </ol>
        </section>

        <section className="bg-ink text-paper">
          <div className="mx-auto grid grid-cols-1 max-w-7xl gap-10 px-5 py-20 md:px-8 lg:grid-cols-[1fr_1.2fr] lg:py-28">
            <motion.h2 {...rise()} className="text-[clamp(2.25rem,5vw,3.75rem)] leading-[0.95] font-extrabold">{tx('Built to feel safe enough to say yes.', 'ออกแบบให้ปลอดภัยพอที่จะตอบตกลง')}</motion.h2>
            <ul className="flex flex-col divide-y divide-paper/15 text-[17px]">
              {trust.map((x, i) => <motion.li key={x} {...rise(i)} className="flex gap-3 py-3.5"><Check className="mt-1 size-5 shrink-0 text-brand" aria-hidden /><span className="text-paper/90">{x}</span></motion.li>)}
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
          <p>{tx('Club names and venues from the', 'ชื่อชมรมและสถานที่จาก')} <a className="underline" href="https://oia.kbu.ac.th/clubs-activities/" target="_blank" rel="noreferrer">{tx('Office of International Affairs, Kasem Bundit University', 'สำนักวิเทศสัมพันธ์ มหาวิทยาลัยเกษมบัณฑิต')}</a>. {tx('KBYOU is a student project, not an official KBU service; its colours are our own design, not official university brand codes. Demo people and activities are synthetic and labelled. Photos: Unsplash (illustrative; not KBU students).', 'KBYOU เป็นโครงการของนักศึกษา ไม่ใช่บริการทางการของมหาวิทยาลัย สีเป็นการออกแบบของทีม ไม่ใช่รหัสสีทางการของมหาวิทยาลัย บุคคลและกิจกรรมตัวอย่างเป็นข้อมูลสมมติและมีป้ายกำกับ ภาพถ่ายจาก Unsplash (ใช้ประกอบ ไม่ใช่นักศึกษา ม.เกษมบัณฑิต)')}</p>
        </div>
      </footer>
    </div>
  )
}
