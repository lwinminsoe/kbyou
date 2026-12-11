import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

export type Lang = 'en' | 'th'

const en = {
  'nav.explore': 'Explore',
  'nav.plans': 'My plans',
  'nav.create': 'Create',
  'nav.buddies': 'Buddies',
  'nav.chats': 'Chats',
  'nav.notifications': 'Notifications',
  'nav.profile': 'Profile',
  'nav.moderation': 'Moderation',
  'nav.signout': 'Sign out',
  'cat.sports': 'Sports', 'cat.gaming': 'Gaming', 'cat.music': 'Music', 'cat.social': 'Social', 'cat.food': 'Food',
  'cat.education': 'Education', 'cat.language_exchange': 'Language exchange', 'cat.creative': 'Creative',
  'cat.volunteering': 'Volunteering', 'cat.campus_life': 'Campus life',
  'when.all': 'Any time', 'when.today': 'Today', 'when.tomorrow': 'Tomorrow', 'when.week': 'This week',
  'avail.weekday_morning': 'Weekday mornings', 'avail.weekday_afternoon': 'Weekday afternoons',
  'avail.weekday_evening': 'Weekday evenings', 'avail.weekend': 'Weekends',
  'size.small': 'Small (2–6)', 'size.medium': 'Medium (7–15)', 'size.large': 'Large (16+)', 'size.any': 'Any size',
  'member.student': 'Student', 'member.teacher': 'Teacher', 'member.staff': 'Staff',
  'act.spotsLeft': '{n} places left', 'act.full': 'Full', 'act.beginner': 'Beginner-friendly',
  'act.requestJoin': 'Request to join', 'act.pending': 'Request sent — waiting for organizer',
  'act.approved': "You're in", 'act.rejected': 'Not accepted this time', 'act.cancelled': 'Cancelled',
  'act.past': 'Finished', 'act.organizer': 'Organizer', 'act.verified': 'Verified organizer',
  'act.uni.approved': 'University approved', 'act.uni.pending': 'Awaiting university approval',
  'act.uni.rejected': 'Not approved by university', 'act.demo': 'Demo activity',
  'act.withdraw': 'Withdraw request', 'act.leave': 'Leave activity', 'act.openChat': 'Open group chat',
  'common.save': 'Save changes', 'common.saving': 'Saving…', 'common.cancel': 'Cancel', 'common.loading': 'Loading…',
  'common.retry': 'Try again', 'common.skip': 'Skip for now', 'common.continue': 'Continue', 'common.back': 'Back',
  'common.demoLabel': 'Demo',
  'notif.join_request_submitted': 'You asked to join {title}',
  'notif.join_request_received': '{actor} wants to join {title}',
  'notif.join_request_approved': "You're in! {actor} approved you for {title}",
  'notif.join_request_rejected': 'Your request for {title} was not accepted',
  'notif.buddy_request_received': '{actor} wants to connect with you',
  'notif.buddy_match': "You and {actor} are now buddies",
  'notif.activity_updated': '{title} changed time or place',
  'notif.activity_cancelled': '{title} was cancelled',
  'notif.participant_removed': 'You were removed from {title}',
  'notif.organizer_verified': 'You are now a verified organizer',
  'notif.university_approval_changed': 'University approval for {title}: {status}',
}

type Key = keyof typeof en

const th: Partial<Record<Key, string>> = {
  'nav.explore': 'สำรวจ',
  'nav.plans': 'แผนของฉัน',
  'nav.create': 'สร้าง',
  'nav.buddies': 'บัดดี้',
  'nav.chats': 'แชท',
  'nav.notifications': 'การแจ้งเตือน',
  'nav.profile': 'โปรไฟล์',
  'nav.moderation': 'ดูแลระบบ',
  'nav.signout': 'ออกจากระบบ',
  'cat.sports': 'กีฬา', 'cat.gaming': 'เกม', 'cat.music': 'ดนตรี', 'cat.social': 'สังสรรค์', 'cat.food': 'อาหาร',
  'cat.education': 'การเรียนรู้', 'cat.language_exchange': 'แลกเปลี่ยนภาษา', 'cat.creative': 'สร้างสรรค์',
  'cat.volunteering': 'จิตอาสา', 'cat.campus_life': 'ชีวิตในมหาวิทยาลัย',
  'when.all': 'ทุกเวลา', 'when.today': 'วันนี้', 'when.tomorrow': 'พรุ่งนี้', 'when.week': 'สัปดาห์นี้',
  'avail.weekday_morning': 'เช้าวันธรรมดา', 'avail.weekday_afternoon': 'บ่ายวันธรรมดา',
  'avail.weekday_evening': 'เย็นวันธรรมดา', 'avail.weekend': 'วันหยุดสุดสัปดาห์',
  'size.small': 'กลุ่มเล็ก (2–6)', 'size.medium': 'กลุ่มกลาง (7–15)', 'size.large': 'กลุ่มใหญ่ (16+)', 'size.any': 'ขนาดไหนก็ได้',
  'member.student': 'นักศึกษา', 'member.teacher': 'อาจารย์', 'member.staff': 'บุคลากร',
  'act.spotsLeft': 'เหลือ {n} ที่', 'act.full': 'เต็มแล้ว', 'act.beginner': 'มือใหม่ก็ร่วมได้',
  'act.requestJoin': 'ขอเข้าร่วม', 'act.pending': 'ส่งคำขอแล้ว — รอผู้จัดอนุมัติ',
  'act.approved': 'คุณได้เข้าร่วมแล้ว', 'act.rejected': 'คำขอครั้งนี้ไม่ได้รับการอนุมัติ', 'act.cancelled': 'ยกเลิกแล้ว',
  'act.past': 'จบแล้ว', 'act.organizer': 'ผู้จัด', 'act.verified': 'ผู้จัดที่ยืนยันแล้ว',
  'act.uni.approved': 'มหาวิทยาลัยอนุมัติแล้ว', 'act.uni.pending': 'รอมหาวิทยาลัยอนุมัติ',
  'act.uni.rejected': 'มหาวิทยาลัยไม่อนุมัติ', 'act.demo': 'กิจกรรมตัวอย่าง',
  'act.withdraw': 'ถอนคำขอ', 'act.leave': 'ออกจากกิจกรรม', 'act.openChat': 'เปิดแชทกลุ่ม',
  'common.save': 'บันทึก', 'common.saving': 'กำลังบันทึก…', 'common.cancel': 'ยกเลิก', 'common.loading': 'กำลังโหลด…',
  'common.retry': 'ลองอีกครั้ง', 'common.skip': 'ข้ามไปก่อน', 'common.continue': 'ต่อไป', 'common.back': 'ย้อนกลับ',
  'common.demoLabel': 'ตัวอย่าง',
  'notif.join_request_submitted': 'คุณขอเข้าร่วม {title}',
  'notif.join_request_received': '{actor} ขอเข้าร่วม {title}',
  'notif.join_request_approved': '{actor} อนุมัติให้คุณเข้าร่วม {title} แล้ว',
  'notif.join_request_rejected': 'คำขอเข้าร่วม {title} ไม่ได้รับการอนุมัติ',
  'notif.buddy_request_received': '{actor} อยากเป็นบัดดี้กับคุณ',
  'notif.buddy_match': 'คุณกับ {actor} เป็นบัดดี้กันแล้ว',
  'notif.activity_updated': '{title} เปลี่ยนเวลาหรือสถานที่',
  'notif.activity_cancelled': '{title} ถูกยกเลิก',
  'notif.participant_removed': 'คุณถูกนำออกจาก {title}',
  'notif.organizer_verified': 'คุณเป็นผู้จัดที่ยืนยันแล้ว',
  'notif.university_approval_changed': 'สถานะการอนุมัติของ {title}: {status}',
}

type Ctx = {
  lang: Lang
  setLang: (l: Lang) => void
  t: (k: Key, vars?: Record<string, string | number>) => string
  /** Inline bilingual copy: keeps the English and Thai versions side by side for review. */
  tx: (en: string, th: string) => string
}
const I18nContext = createContext<Ctx | null>(null)

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem('kbyou.lang') as Lang) || 'en')
  useEffect(() => {
    localStorage.setItem('kbyou.lang', lang)
    document.documentElement.lang = lang
  }, [lang])
  const value = useMemo<Ctx>(() => ({
    lang,
    setLang,
    t: (k, vars) => {
      let s: string = (lang === 'th' && th[k]) || en[k] || k
      if (vars) for (const [name, v] of Object.entries(vars)) s = s.replaceAll(`{${name}}`, String(v))
      return s
    },
    tx: (enText, thText) => (lang === 'th' ? thText : enText),
  }), [lang])
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n outside provider')
  return ctx
}

/** Teacher/staff are institutional identities: shown as such only after a moderator verifies them. */
export function memberLabel(type: 'student' | 'teacher' | 'staff', verified: boolean, lang: Lang) {
  const names = { student: ['Student', 'นักศึกษา'], teacher: ['Teacher', 'อาจารย์'], staff: ['Staff', 'บุคลากร'] }[type]
  const name = names[lang === 'th' ? 1 : 0]
  if (type === 'student' || verified) return name
  return lang === 'th' ? `${name} (ยังไม่ยืนยัน)` : `${name} (unverified)`
}

export function languageName(code: string, lang: Lang) {
  const names: Record<string, [string, string]> = {
    th: ['Thai', 'ไทย'], en: ['English', 'อังกฤษ'], zh: ['Chinese', 'จีน'], my: ['Burmese', 'พม่า'], ja: ['Japanese', 'ญี่ปุ่น'],
    ko: ['Korean', 'เกาหลี'], vi: ['Vietnamese', 'เวียดนาม'], lo: ['Lao', 'ลาว'], km: ['Khmer', 'เขมร'],
    id: ['Indonesian', 'อินโดนีเซีย'], es: ['Spanish', 'สเปน'], fr: ['French', 'ฝรั่งเศส'],
  }
  const n = names[code]
  return n ? n[lang === 'th' ? 1 : 0] : code
}
