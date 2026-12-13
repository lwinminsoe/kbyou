import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { ImagePlus, Trash2, Landmark } from 'lucide-react'
import { Cover } from '../components/Cover'
import { useToast } from '../components/toast'
import { Button, Chip, ErrorNote, Field, Input, PageHeader, Select, Spinner, Textarea } from '../components/ui'
import { useAuth } from '../lib/auth'
import { CATEGORIES, LANGUAGE_CODES, type Activity, type Category } from '../lib/domain'
import { toLocalInput } from '../lib/format'
import { must, useAsync } from '../lib/hooks'
import { languageName, useI18n } from '../lib/i18n'
import { errorMessage, supabase } from '../lib/supabase'

type Errors = Partial<Record<'title' | 'category' | 'start' | 'end' | 'location' | 'description' | 'capacity' | 'languages' | 'cover', string>>

function defaultStart() {
  const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(17, 0, 0, 0)
  return d
}

export default function ActivityForm() {
  const { id } = useParams()
  const editing = Boolean(id)
  const { session, isModerator } = useAuth()
  const { t, tx, lang } = useI18n()
  const toast = useToast()
  const navigate = useNavigate()

  const [title, setTitle] = useState('')
  const [category, setCategory] = useState<Category | null>(null)
  // Default slot: tomorrow 17:00 to 19:00. Computed once (lazy initial state), not on every render.
  const [start, setStart] = useState(() => toLocalInput(defaultStart()))
  const [end, setEnd] = useState(() => toLocalInput(new Date(defaultStart().getTime() + 2 * 3600e3)))
  const [location, setLocation] = useState('')
  const [description, setDescription] = useState('')
  const [capacity, setCapacity] = useState('10')
  const [languages, setLanguages] = useState<string[]>(['th', 'en'])
  const [beginner, setBeginner] = useState(true)
  const [uniApproval, setUniApproval] = useState(false)
  const [clubId, setClubId] = useState('')
  const [coverPath, setCoverPath] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  // Only clubs this person may post as: moderators → all; a verified organizer → their own club.
  // The database enforces the same rule (guard_activity / can_use_club).
  const clubs = useAsync(async () => {
    const all = must(await supabase.from('clubs').select('id, name').order('name'))
    if (isModerator) return all
    const org = must(await supabase.from('organizers').select('club_id, verified').eq('user_id', session!.user.id).maybeSingle()) as { club_id: string | null; verified: boolean } | null
    return all.filter((c) => org?.verified && org.club_id === c.id)
  }, [isModerator, session?.user.id])
  const existing = useAsync<Activity | null>(async () => {
    if (!id) return null
    return must(await supabase.from('activities').select('*').eq('id', id).single())
  }, [id])

  useEffect(() => {
    const a = existing.data
    if (!a) return
    setTitle(a.title); setCategory(a.category); setStart(toLocalInput(new Date(a.starts_at))); setEnd(toLocalInput(new Date(a.ends_at)))
    setLocation(a.location); setDescription(a.description); setCapacity(String(a.capacity)); setLanguages(a.languages)
    setBeginner(a.beginner_friendly); setUniApproval(a.requires_university_approval); setClubId(a.club_id ?? ''); setCoverPath(a.cover_path)
  }, [existing.data])

  if (editing && existing.loading) return <Spinner />
  if (editing && existing.data && existing.data.organizer_id !== session?.user.id) return <ErrorNote message={tx('Only the organizer can edit this activity.', 'เฉพาะผู้จัดเท่านั้นที่แก้ไขกิจกรรมนี้ได้')} />

  function validate(): Errors {
    const e: Errors = {}
    if (title.trim().length < 3) e.title = tx('Give it a name of at least 3 characters.', 'ตั้งชื่ออย่างน้อย 3 ตัวอักษร')
    if (!category) e.category = tx('Pick the category that fits best.', 'เลือกหมวดหมู่ที่เหมาะที่สุด')
    const s = new Date(start), en = new Date(end)
    if (isNaN(s.getTime())) e.start = tx('Choose a start date and time.', 'เลือกวันและเวลาเริ่ม')
    else if (!editing && s < new Date()) e.start = tx('Start time must be in the future.', 'เวลาเริ่มต้องเป็นเวลาในอนาคต')
    if (isNaN(en.getTime()) || en <= s) e.end = tx('End time must be after the start.', 'เวลาจบต้องหลังเวลาเริ่ม')
    else if (en.getTime() - s.getTime() > 3 * 86400e3) e.end = tx('Activities can last up to 3 days.', 'กิจกรรมจัดได้นานสุด 3 วัน')
    if (location.trim().length < 2) e.location = tx('Where should people meet?', 'นัดเจอกันที่ไหน?')
    if (description.trim().length < 10) e.description = tx('Describe it in at least 10 characters — what will happen, what to bring.', 'อธิบายอย่างน้อย 10 ตัวอักษร — ทำอะไร ต้องเตรียมอะไรมา')
    const c = Number(capacity)
    if (!Number.isInteger(c) || c < 2 || c > 500) e.capacity = tx('Between 2 and 500 people.', 'ระหว่าง 2 ถึง 500 คน')
    else if (existing.data && c < existing.data.approved_count) e.capacity = tx(`${existing.data.approved_count} people are already approved.`, `อนุมัติไปแล้ว ${existing.data.approved_count} คน`)
    if (languages.length === 0) e.languages = tx('Pick at least one language.', 'เลือกอย่างน้อยหนึ่งภาษา')
    if (languages.length > 6) e.languages = tx('Pick up to 6 languages.', 'เลือกได้สูงสุด 6 ภาษา')
    return e
  }

  async function uploadCover(file: File) {
    if (!session) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return setErrors((x) => ({ ...x, cover: tx('Use a JPG, PNG or WebP image.', 'ใช้ไฟล์ JPG, PNG หรือ WebP') }))
    if (file.size > 5 * 1024 * 1024) return setErrors((x) => ({ ...x, cover: tx('Images must be 5 MB or smaller.', 'รูปต้องมีขนาดไม่เกิน 5 MB') }))
    setUploading(true)
    const path = `${session.user.id}/${crypto.randomUUID()}.${file.type.split('/')[1]}`
    const { error } = await supabase.storage.from('covers').upload(path, file, { contentType: file.type })
    setUploading(false)
    if (error) return setErrors((x) => ({ ...x, cover: errorMessage(error) }))
    setErrors((x) => ({ ...x, cover: undefined }))
    setCoverPath(path)
  }

  async function submit(ev: FormEvent) {
    ev.preventDefault()
    const e = validate()
    setErrors(e); setFormError(null)
    if (Object.values(e).some(Boolean)) {
      document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
      return
    }
    setBusy(true)
    const payload = {
      title: title.trim(), category: category!, starts_at: new Date(start).toISOString(), ends_at: new Date(end).toISOString(),
      location: location.trim(), description: description.trim(), capacity: Number(capacity), languages,
      beginner_friendly: beginner, requires_university_approval: uniApproval, club_id: clubId || null, cover_path: coverPath,
    }
    const res = editing
      ? await supabase.from('activities').update(payload).eq('id', id!).select('id').single()
      : await supabase.from('activities').insert({ ...payload, organizer_id: session!.user.id }).select('id').single()
    setBusy(false)
    if (res.error) return setFormError(errorMessage(res.error))
    toast('success', editing ? tx('Changes saved. Participants were notified of time or place changes.', 'บันทึกแล้ว ผู้เข้าร่วมได้รับแจ้งหากเวลาหรือสถานที่เปลี่ยน') : tx('Activity published. You can now review join requests.', 'เผยแพร่กิจกรรมแล้ว ตอนนี้คุณพิจารณาคำขอเข้าร่วมได้'))
    navigate(`/app/activity/${res.data.id}`, { replace: true })
  }

  const toggleLang = (c: string) => setLanguages((x) => (x.includes(c) ? x.filter((y) => y !== c) : [...x, c]))

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title={editing ? tx('Edit activity', 'แก้ไขกิจกรรม') : tx('Start something', 'เริ่มกิจกรรมใหม่')} sub={editing ? undefined : tx('Anyone at KBU can host. People ask to join, and you choose who comes.', 'ทุกคนใน ม.เกษมบัณฑิตเป็นผู้จัดได้ คนอื่นขอเข้าร่วม แล้วคุณเลือกเองว่าใครได้มา')} />
      <form onSubmit={submit} noValidate className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-6">
          <Field label={tx('Activity name', 'ชื่อกิจกรรม')} htmlFor="title" error={errors.title}>
            <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={90} aria-invalid={!!errors.title} placeholder={tx('e.g. Sunday morning futsal', 'เช่น ฟุตซอลเช้าวันอาทิตย์')} />
          </Field>

          <fieldset>
            <legend className="mb-2 text-sm font-semibold">{tx('Category', 'หมวดหมู่')}</legend>
            <div className="flex flex-wrap gap-2" aria-invalid={!!errors.category} tabIndex={errors.category ? -1 : undefined}>
              {CATEGORIES.map((c) => (
                <Chip key={c.id} selected={category === c.id} onClick={() => setCategory(c.id)} icon={<c.icon className="size-4" aria-hidden />}>{t(`cat.${c.id}`)}</Chip>
              ))}
            </div>
            {errors.category && <p role="alert" className="mt-1.5 text-[13px] font-medium text-danger">{errors.category}</p>}
          </fieldset>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label={tx('Starts', 'เริ่ม')} htmlFor="start" error={errors.start}>
              <Input id="start" type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} aria-invalid={!!errors.start} />
            </Field>
            <Field label={tx('Ends', 'จบ')} htmlFor="end" error={errors.end}>
              <Input id="end" type="datetime-local" value={end} onChange={(e) => setEnd(e.target.value)} aria-invalid={!!errors.end} />
            </Field>
          </div>

          <Field label={tx('Location', 'สถานที่')} htmlFor="location" error={errors.location} hint={tx('Be specific: building, floor, or a landmark people can find.', 'ระบุให้ชัด: อาคาร ชั้น หรือจุดสังเกตที่หาง่าย')}>
            <Input id="location" value={location} onChange={(e) => setLocation(e.target.value)} maxLength={120} aria-invalid={!!errors.location} />
          </Field>

          <Field label={tx('Description', 'รายละเอียด')} htmlFor="description" error={errors.description} hint={`${description.length}/2000 · ${tx("What happens, what to bring, who it's for.", 'ทำอะไร ต้องเตรียมอะไร เหมาะกับใคร')}`}>
            <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} rows={6} aria-invalid={!!errors.description} />
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label={tx('Participant limit', 'จำนวนผู้เข้าร่วมสูงสุด')} htmlFor="capacity" error={errors.capacity} hint={tx('Not counting you.', 'ไม่นับตัวคุณ')}>
              <Input id="capacity" type="number" inputMode="numeric" min={2} max={500} value={capacity} onChange={(e) => setCapacity(e.target.value)} aria-invalid={!!errors.capacity} />
            </Field>
            <Field label={tx('Club (optional)', 'ชมรม (ไม่บังคับ)')} htmlFor="club" hint={tx('Only a club’s verified organizer can post as that club.', 'เฉพาะผู้จัดที่ยืนยันแล้วของชมรมเท่านั้นที่โพสต์ในนามชมรมได้')}>
              <Select id="club" value={clubId} onChange={(e) => setClubId(e.target.value)}>
                <option value="">{tx('Not a club activity', 'ไม่ใช่กิจกรรมของชมรม')}</option>
                {(clubs.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                {/* Keep an existing club link visible when editing, even if it is not one you can assign. */}
                {clubId && !(clubs.data ?? []).some((c) => c.id === clubId) && <option value={clubId}>{tx('Current club (set by a moderator)', 'ชมรมปัจจุบัน (กำหนดโดยผู้ดูแล)')}</option>}
              </Select>
            </Field>
          </div>

          <fieldset>
            <legend className="mb-2 text-sm font-semibold">{tx('Languages spoken', 'ภาษาที่ใช้')}</legend>
            <div className="flex flex-wrap gap-2">
              {LANGUAGE_CODES.map((c) => <Chip key={c} selected={languages.includes(c)} onClick={() => toggleLang(c)}>{languageName(c, lang)}</Chip>)}
            </div>
            {errors.languages && <p role="alert" className="mt-1.5 text-[13px] font-medium text-danger">{errors.languages}</p>}
          </fieldset>

          <div className="flex flex-col gap-3">
            <label className="flex cursor-pointer items-start gap-3 rounded-[10px] border-[1.5px] border-line bg-paper p-4 has-checked:border-ink">
              <input type="checkbox" checked={beginner} onChange={(e) => setBeginner(e.target.checked)} className="mt-1 size-4 accent-brand" />
              <span><span className="font-semibold">{t('act.beginner')}</span><br /><span className="text-sm text-ink-2">{tx('No experience or equipment needed. Shown as a comfort signal on Explore.', 'ไม่ต้องมีประสบการณ์หรืออุปกรณ์ แสดงเป็นสัญญาณให้มือใหม่ในหน้าสำรวจ')}</span></span>
            </label>
            <label className="flex cursor-pointer items-start gap-3 rounded-[10px] border-[1.5px] border-line bg-paper p-4 has-checked:border-ink">
              <input type="checkbox" checked={uniApproval} onChange={(e) => setUniApproval(e.target.checked)} className="mt-1 size-4 accent-brand" />
              <span><span className="flex items-center gap-1.5 font-semibold"><Landmark className="size-4" aria-hidden />{tx('Needs official university approval', 'ต้องได้รับอนุมัติจากมหาวิทยาลัย')}</span>
                <span className="text-sm text-ink-2">{tx('For events using university facilities or the KBU name. It shows as “Awaiting university approval” until a KBU moderator decides. You cannot approve it yourself.', 'สำหรับกิจกรรมที่ใช้สถานที่หรือชื่อของมหาวิทยาลัย จะแสดงว่า “รอมหาวิทยาลัยอนุมัติ” จนกว่าผู้ดูแลจะตัดสิน คุณอนุมัติเองไม่ได้')}</span></span>
            </label>
          </div>

          {formError && <ErrorNote message={formError} />}
          <div className="flex gap-3">
            <Button type="submit" size="lg" busy={busy} disabled={uploading}>{editing ? t('common.save') : tx('Publish activity', 'เผยแพร่กิจกรรม')}</Button>
            <Button type="button" variant="ghost" size="lg" onClick={() => navigate(-1)}>{t('common.cancel')}</Button>
          </div>
        </div>

        {/* Live preview of the cover */}
        <aside className="flex flex-col gap-3 lg:sticky lg:top-24 lg:self-start">
          <p className="text-sm font-semibold">{tx('Cover', 'ภาพปก')}</p>
          <div className="aspect-[16/10] overflow-hidden rounded-card">
            {category ? <Cover id={id ?? category} category={category} title={title} coverPath={coverPath} sizes="320px" /> :
              <div className="flex h-full items-center justify-center bg-sand p-6 text-center text-sm text-ink-3">{tx('Pick a category to see your cover', 'เลือกหมวดหมู่เพื่อดูภาพปก')}</div>}
          </div>
          <p className="text-[13px] text-ink-3">{tx('We pick a photo that fits your activity. Upload your own if you have the rights to use it.', 'เราเลือกรูปที่เข้ากับกิจกรรมของคุณ หรืออัปโหลดรูปของคุณเองได้หากมีสิทธิ์ใช้งาน')}</p>
          <div className="flex gap-2">
            <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border-[1.5px] border-ink px-4 text-sm font-semibold hover:bg-sand has-focus-visible:outline-2 has-focus-visible:outline-brand-deep">
              <ImagePlus className="size-4" aria-hidden />{uploading ? tx('Uploading…', 'กำลังอัปโหลด…') : tx('Upload photo', 'อัปโหลดรูป')}
              <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => e.target.files?.[0] && uploadCover(e.target.files[0])} />
            </label>
            {coverPath && <Button type="button" size="sm" variant="ghost" onClick={() => setCoverPath(null)}><Trash2 className="size-4" />{tx('Remove', 'ลบ')}</Button>}
          </div>
          {errors.cover && <p role="alert" className="text-[13px] font-medium text-danger">{errors.cover}</p>}
        </aside>
      </form>
    </div>
  )
}
