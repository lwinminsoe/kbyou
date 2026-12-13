import { createClient } from '@supabase/supabase-js'
import type { Database } from './database.types'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const supabaseConfigured = Boolean(url && anonKey)

/** What an emailed auth link put in the URL (`type=recovery`, or an error such as an expired link).
 *  Read before supabase-js consumes the URL, so pages can explain what happened. A page that shows
 *  `error` clears it, so the message appears once. */
export const authLink = (() => {
  if (typeof window === 'undefined') return { type: null as string | null, error: null as string | null }
  const hash = new URLSearchParams(window.location.hash.slice(1))
  const query = new URLSearchParams(window.location.search)
  const get = (k: string) => hash.get(k) ?? query.get(k)
  return { type: get('type'), error: get('error_code') ?? get('error_description') ?? get('error') }
})()

/** Set while this tab holds a session that came from a password reset link, so a reload keeps the form. */
export const RECOVERY_KEY = 'kbyou.recovery'
if (typeof window !== 'undefined' && authLink.type === 'recovery' && !authLink.error) sessionStorage.setItem(RECOVERY_KEY, '1')

export const supabase = createClient<Database>(url ?? 'http://127.0.0.1:54421', anonKey ?? 'missing-anon-key', {
  auth: { persistSession: true, autoRefreshToken: true },
})

if (import.meta.env.DEV) (window as unknown as { __kbyouSupabase: unknown }).__kbyouSupabase = supabase

export function publicFileUrl(bucket: 'avatars' | 'covers', path: string | null | undefined) {
  if (!path) return null
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl
}

// Thai versions of the database's user-facing messages (matched by prefix).
const TH_ERRORS: [string, string][] = [
  ['Too many emails were sent', 'มีการส่งอีเมลมากเกินไป กรุณารอสักครู่แล้วลองอีกครั้ง'],
  ['Confirm your email first', 'กรุณายืนยันอีเมลก่อน ตรวจสอบกล่องจดหมายของคุณ'],
  ['Choose a password that is different', 'เลือกรหัสผ่านที่ต่างจากรหัสผ่านเดิม'],
  ['Sign in required', 'กรุณาเข้าสู่ระบบ'],
  ['Activity not found', 'ไม่พบกิจกรรม'],
  ['You are organizing this activity', 'คุณเป็นผู้จัดกิจกรรมนี้'],
  ['This activity is no longer accepting requests', 'กิจกรรมนี้ไม่รับคำขอแล้ว'],
  ['You cannot join this activity', 'คุณเข้าร่วมกิจกรรมนี้ไม่ได้'],
  ['This activity is full', 'กิจกรรมนี้เต็มแล้ว'],
  ['Limit reached: 20 join requests', 'ส่งคำขอเข้าร่วมครบ 20 ครั้งใน 24 ชั่วโมงแล้ว'],
  ['You already have a', 'คุณส่งคำขอสำหรับกิจกรรมนี้แล้ว'],
  ['The organizer has not accepted', 'ผู้จัดไม่ได้รับคำขอของคุณสำหรับกิจกรรมนี้'],
  ['Only the organizer', 'เฉพาะผู้จัดเท่านั้นที่ทำได้'],
  ['This request was already', 'คำขอนี้ได้รับการจัดการแล้ว'],
  ['No places left', 'ไม่มีที่ว่างแล้ว เพิ่มจำนวนที่หรือปฏิเสธคำขอ'],
  ['You have no active request', 'คุณไม่มีคำขอที่ใช้งานอยู่สำหรับกิจกรรมนี้'],
  ['Start time must be in the future', 'เวลาเริ่มต้องเป็นเวลาในอนาคต'],
  ['Activities can be scheduled up to 180 days', 'สร้างกิจกรรมล่วงหน้าได้ไม่เกิน 180 วัน'],
  ['Limit reached: 5 new activities', 'สร้างกิจกรรมได้ 5 รายการต่อ 24 ชั่วโมง'],
  ['Capacity cannot be lower', 'จำนวนที่ต้องไม่น้อยกว่าจำนวนผู้ที่อนุมัติแล้ว'],
  ['You cannot connect', 'คุณเชื่อมต่อกับคนนี้ไม่ได้'],
  ['This person is not accepting', 'คนนี้ไม่ได้เปิดรับคำขอบัดดี้'],
  ['You are already connected', 'คุณเป็นบัดดี้กันอยู่แล้ว'],
  ['Your request is already waiting', 'คำขอของคุณกำลังรอการตอบกลับ'],
  ['Limit reached: 20 connection requests', 'ส่งคำขอบัดดี้ครบ 20 ครั้งใน 24 ชั่วโมงแล้ว'],
  ['You are sending messages too quickly', 'คุณส่งข้อความเร็วเกินไป รอสักครู่'],
  ['This activity was cancelled', 'กิจกรรมนี้ถูกยกเลิก แชทอ่านได้อย่างเดียว'],
  ['Report limit reached', 'ส่งรายงานครบจำนวนสำหรับวันนี้แล้ว'],
  ['You can only report messages in your own chats', 'รายงานได้เฉพาะข้อความในแชทของคุณ'],
  ['Moderator access required', 'ต้องเป็นผู้ดูแลเท่านั้น'],
  ['Give a reason', 'กรุณาระบุเหตุผล (อย่างน้อย 5 ตัวอักษร) การเข้าถึงจะถูกบันทึก'],
  ['That student ID is already registered', 'รหัสนักศึกษานี้ถูกใช้กับบัญชีอื่นแล้ว'],
  ['Cannot reach the server', 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ตรวจสอบอินเทอร์เน็ตแล้วลองอีกครั้ง'],
  ['You do not have permission', 'คุณไม่มีสิทธิ์ทำรายการนี้'],
  ['That already exists', 'มีข้อมูลนี้อยู่แล้ว'],
  ['User already registered', 'อีเมลนี้มีบัญชีอยู่แล้ว'],
  ['Something went wrong', 'เกิดข้อผิดพลาด กรุณาลองอีกครั้ง'],
]

/** Turns a Supabase/PostgREST error into a sentence a person can act on, in the UI language. */
export function errorMessage(err: unknown): string {
  const msg = englishMessage(err)
  if (typeof localStorage !== 'undefined' && localStorage.getItem('kbyou.lang') === 'th') {
    const hit = TH_ERRORS.find(([en]) => msg.startsWith(en))
    if (hit) return hit[1]
  }
  return msg
}

function englishMessage(err: unknown): string {
  if (!err) return 'Something went wrong. Please try again.'
  const e = err as { message?: string; code?: string }
  // Supabase Auth error codes (https://supabase.com/docs/guides/auth/debugging/error-codes)
  if (e.code === 'over_email_send_rate_limit' || e.message?.includes('email rate limit exceeded')) return 'Too many emails were sent. Please wait a few minutes and try again.'
  if (e.code === 'email_not_confirmed') return 'Confirm your email first. Check your inbox for the link we sent.'
  if (e.code === 'same_password') return 'Choose a password that is different from your current one.'
  if (e.code === '23505' && !e.message?.startsWith('You')) return 'That already exists.'
  if (e.code === '42501' && e.message?.includes('row-level security')) return 'You do not have permission to do that.'
  if (e.message?.includes('Failed to fetch') || e.message?.includes('NetworkError')) return 'Cannot reach the server. Check your connection and try again.'
  return e.message || 'Something went wrong. Please try again.'
}
