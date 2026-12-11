import { useState } from 'react'
import { motion } from 'motion/react'
import { clsx } from 'clsx'
import { Camera, Lock, Check } from 'lucide-react'
import { Avatar, Chip, Field, Input, Select, Textarea } from './ui'
import { AVAILABILITY, CATEGORIES, FACULTIES, GROUP_SIZES, LANGUAGE_CODES, MBTI, ZODIAC, type Category, type GroupSize, type MemberType } from '../lib/domain'
import { languageName, useI18n } from '../lib/i18n'
import { errorMessage, supabase } from '../lib/supabase'

export type Draft = {
  display_name: string; member_type: MemberType; student_id: string; faculty: string; major: string
  academic_year: string; bio: string; avatar_path: string | null
  categories: Category[]; languages: string[]; group_size: GroupSize; availability: string[]
  beginner_friendly_only: boolean; mbti: string; zodiac: string; share_mbti: boolean; share_zodiac: boolean; discoverable: boolean
}

export function draftErrors(d: Draft, step: 'about' | 'all' = 'all') {
  const e: Partial<Record<keyof Draft, string>> = {}
  if (!d.display_name.trim()) e.display_name = 'Add the name people will see.'
  if (d.student_id && !/^[A-Za-z0-9-]{5,20}$/.test(d.student_id)) e.student_id = 'Use 5–20 letters, numbers or dashes.'
  if (d.member_type === 'student' && d.academic_year && !(+d.academic_year >= 1 && +d.academic_year <= 8)) e.academic_year = 'Year 1–8.'
  if (step === 'all' && d.languages.length > 8) e.languages = 'Pick up to 8.'
  return e
}

/** Persist a draft. Resolves only after every table write is confirmed. */
export async function saveDraft(userId: string, d: Draft, extra: { onboarded?: boolean } = {}) {
  const profile = await supabase.from('profiles').update({
    display_name: d.display_name.trim(), member_type: d.member_type, faculty: d.faculty || null, major: d.major.trim() || null,
    academic_year: d.member_type === 'student' && d.academic_year ? Number(d.academic_year) : null,
    bio: d.bio.trim() || null, avatar_path: d.avatar_path, ...extra,
  }).eq('id', userId)
  if (profile.error) throw profile.error
  const prefs = await supabase.from('comfort_prefs').update({
    categories: d.categories, languages: d.languages, group_size: d.group_size, availability: d.availability,
    beginner_friendly_only: d.beginner_friendly_only, mbti: d.mbti || null, zodiac: d.zodiac || null,
    share_mbti: d.share_mbti && !!d.mbti, share_zodiac: d.share_zodiac && !!d.zodiac, discoverable: d.discoverable,
  }).eq('user_id', userId)
  if (prefs.error) throw prefs.error
  const ident = await supabase.from('private_identity').update({ student_id: d.member_type === 'student' && d.student_id.trim() ? d.student_id.trim() : null }).eq('user_id', userId)
  if (ident.error) {
    if ((ident.error as { code?: string }).code === '23505') throw new Error('That student ID is already registered to another account.')
    throw ident.error
  }
}

type Props = { d: Draft; set: (patch: Partial<Draft>) => void; errors?: Partial<Record<keyof Draft, string>> }

export function AboutFields({ d, set, errors = {}, userId }: Props & { userId: string }) {
  const { t } = useI18n()
  const [uploading, setUploading] = useState(false)
  const [photoError, setPhotoError] = useState<string | null>(null)
  async function upload(file: File) {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return setPhotoError('Use a JPG, PNG or WebP image.')
    if (file.size > 3 * 1024 * 1024) return setPhotoError('Photos must be 3 MB or smaller.')
    setUploading(true); setPhotoError(null)
    const path = `${userId}/${crypto.randomUUID()}.${file.type.split('/')[1]}`
    const { error } = await supabase.storage.from('avatars').upload(path, file, { contentType: file.type })
    setUploading(false)
    if (error) return setPhotoError(errorMessage(error))
    set({ avatar_path: path })
  }
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-4">
        <Avatar path={d.avatar_path} name={d.display_name || '?'} size={80} />
        <div>
          <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border-[1.5px] border-ink px-4 text-sm font-semibold hover:bg-sand has-focus-visible:outline-2 has-focus-visible:outline-violet">
            <Camera className="size-4" aria-hidden />{uploading ? 'Uploading…' : d.avatar_path ? 'Change photo' : 'Add a photo'}
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
          </label>
          <p className="mt-1 text-[13px] text-ink-3">Optional. A real photo of you helps people recognise you on the day.</p>
          {photoError && <p role="alert" className="text-[13px] text-danger">{photoError}</p>}
        </div>
      </div>
      <Field label="Display name" htmlFor="dn" error={errors.display_name}>
        <Input id="dn" value={d.display_name} onChange={(e) => set({ display_name: e.target.value })} maxLength={60} aria-invalid={!!errors.display_name} />
      </Field>
      <fieldset>
        <legend className="mb-1.5 text-sm font-semibold">I am a</legend>
        <div className="flex gap-2">
          {(['student', 'teacher', 'staff'] as MemberType[]).map((m) => (
            <Chip key={m} selected={d.member_type === m} onClick={() => set({ member_type: m })}>{t(`member.${m}`)}</Chip>
          ))}
        </div>
      </fieldset>
      {d.member_type === 'student' && (
        <Field label="Student ID (optional)" htmlFor="sid" error={errors.student_id}
          hint={<span className="flex items-start gap-1.5"><Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden />Private. Never shown on your profile, in search, chat or buddy matching. Only you and, when necessary, a KBYOU moderator can see it — and every moderator view is logged.</span>}>
          <Input id="sid" value={d.student_id} onChange={(e) => set({ student_id: e.target.value })} maxLength={20} autoComplete="off" aria-invalid={!!errors.student_id} />
        </Field>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Faculty" htmlFor="fac">
          <Select id="fac" value={d.faculty} onChange={(e) => set({ faculty: e.target.value })}>
            <option value="">Prefer not to say</option>
            {FACULTIES.map((f) => <option key={f}>{f}</option>)}
          </Select>
        </Field>
        <Field label={d.member_type === 'student' ? 'Major' : 'Department'} htmlFor="major">
          <Input id="major" value={d.major} onChange={(e) => set({ major: e.target.value })} maxLength={80} />
        </Field>
      </div>
      {d.member_type === 'student' && (
        <Field label="Academic year" htmlFor="yr" error={errors.academic_year}>
          <Select id="yr" value={d.academic_year} onChange={(e) => set({ academic_year: e.target.value })}>
            <option value="">Prefer not to say</option>
            {[1, 2, 3, 4, 5, 6].map((y) => <option key={y} value={y}>Year {y}</option>)}
          </Select>
        </Field>
      )}
      <Field label="About you (optional)" htmlFor="bio" hint={`${d.bio.length}/280`}>
        <Textarea id="bio" value={d.bio} onChange={(e) => set({ bio: e.target.value })} maxLength={280} placeholder="What do you like doing? What would you like to try?" />
      </Field>
    </div>
  )
}

/** Big tactile interest tiles; selection animates the tile, not the page. */
export function InterestFields({ d, set }: Props) {
  const { t } = useI18n()
  const toggle = (c: Category) => set({ categories: d.categories.includes(c) ? d.categories.filter((x) => x !== c) : [...d.categories, c] })
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {CATEGORIES.map((c) => {
        const on = d.categories.includes(c.id)
        return (
          <li key={c.id}>
            <motion.button type="button" aria-pressed={on} onClick={() => toggle(c.id)} whileTap={{ scale: 0.95 }}
              className={clsx('relative flex aspect-[4/3] w-full flex-col justify-between overflow-hidden rounded-card border-[1.5px] p-3.5 text-left transition-colors',
                on ? 'border-ink' : 'border-line bg-paper hover:border-ink-3')}
              style={on ? { background: c.bg, color: c.fg } : undefined}>
              <motion.span animate={{ rotate: on ? -8 : 0, scale: on ? 1.15 : 1 }} transition={{ type: 'spring', stiffness: 400, damping: 15 }} className="origin-bottom-left">
                <c.icon className="size-7" strokeWidth={1.75} aria-hidden />
              </motion.span>
              <span className="font-display text-[17px] leading-tight font-bold">{t(`cat.${c.id}`)}</span>
              {on && (
                <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute top-2.5 right-2.5 flex size-6 items-center justify-center rounded-full bg-ink text-lime">
                  <Check className="size-3.5" strokeWidth={3} aria-hidden />
                </motion.span>
              )}
            </motion.button>
          </li>
        )
      })}
    </ul>
  )
}

export function ComfortFields({ d, set }: Props) {
  const { t, lang } = useI18n()
  const toggle = <K extends 'languages' | 'availability'>(k: K, v: string) =>
    set({ [k]: d[k].includes(v) ? d[k].filter((x) => x !== v) : [...d[k], v] } as Partial<Draft>)
  return (
    <div className="flex flex-col gap-7">
      <fieldset>
        <legend className="mb-1 font-semibold">Languages you're comfortable using</legend>
        <p className="mb-3 text-sm text-ink-2">We'll point out activities where people speak them.</p>
        <div className="flex flex-wrap gap-2">
          {LANGUAGE_CODES.map((c) => <Chip key={c} selected={d.languages.includes(c)} onClick={() => toggle('languages', c)}>{languageName(c, lang)}</Chip>)}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-3 font-semibold">Group size you enjoy</legend>
        <div className="flex flex-wrap gap-2">
          {GROUP_SIZES.map((g) => <Chip key={g} selected={d.group_size === g} onClick={() => set({ group_size: g })}>{t(`size.${g}`)}</Chip>)}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-3 font-semibold">When you're usually free</legend>
        <div className="flex flex-wrap gap-2">
          {AVAILABILITY.map((a) => <Chip key={a} selected={d.availability.includes(a)} onClick={() => toggle('availability', a)}>{t(`avail.${a}`)}</Chip>)}
        </div>
      </fieldset>
      <label className="flex cursor-pointer items-start gap-3 rounded-[10px] border-[1.5px] border-line bg-paper p-4 has-checked:border-ink">
        <input type="checkbox" checked={d.beginner_friendly_only} onChange={(e) => set({ beginner_friendly_only: e.target.checked })} className="mt-1 size-4 accent-violet" />
        <span><span className="font-semibold">Only recommend beginner-friendly activities</span><br /><span className="text-sm text-ink-2">You can still browse everything.</span></span>
      </label>
    </div>
  )
}

export function IcebreakerFields({ d, set }: Props) {
  return (
    <div className="flex flex-col gap-6">
      <p className="rounded-[10px] bg-sky-soft px-4 py-3 text-sm text-ink">
        Just for fun. MBTI and star signs are conversation starters, not science — KBYOU never uses them to rank or match people.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Field label="MBTI" htmlFor="mbti">
            <Select id="mbti" value={d.mbti} onChange={(e) => set({ mbti: e.target.value, share_mbti: !!e.target.value && d.share_mbti })}>
              <option value="">Skip</option>{MBTI.map((m) => <option key={m}>{m}</option>)}
            </Select>
          </Field>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" disabled={!d.mbti} checked={d.share_mbti} onChange={(e) => set({ share_mbti: e.target.checked })} className="size-4 accent-violet" />Show on my buddy card</label>
        </div>
        <div className="flex flex-col gap-2">
          <Field label="Star sign" htmlFor="zod">
            <Select id="zod" value={d.zodiac} onChange={(e) => set({ zodiac: e.target.value, share_zodiac: !!e.target.value && d.share_zodiac })}>
              <option value="">Skip</option>{ZODIAC.map((z) => <option key={z} value={z}>{z[0].toUpperCase() + z.slice(1)}</option>)}
            </Select>
          </Field>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" disabled={!d.zodiac} checked={d.share_zodiac} onChange={(e) => set({ share_zodiac: e.target.checked })} className="size-4 accent-violet" />Show on my buddy card</label>
        </div>
      </div>
      <label className="flex cursor-pointer items-start gap-3 rounded-[10px] border-[1.5px] border-line bg-paper p-4 has-checked:border-ink">
        <input type="checkbox" checked={d.discoverable} onChange={(e) => set({ discoverable: e.target.checked })} className="mt-1 size-4 accent-violet" />
        <span><span className="font-semibold">Suggest me as a buddy</span><br /><span className="text-sm text-ink-2">Others with shared interests can find you in Buddies. Turn off anytime; existing connections stay.</span></span>
      </label>
    </div>
  )
}
