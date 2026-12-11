import { useState } from 'react'
import { Button, ErrorNote, Field, Select, Textarea } from './ui'
import { Dialog } from './Dialog'
import { useToast } from './toast'
import { useAuth } from '../lib/auth'
import { useI18n } from '../lib/i18n'
import { errorMessage, supabase } from '../lib/supabase'

const REASONS = [
  ['spam', 'Spam or advertising', 'สแปมหรือโฆษณา'], ['harassment', 'Harassment or bullying', 'คุกคามหรือกลั่นแกล้ง'],
  ['inappropriate', 'Inappropriate content', 'เนื้อหาไม่เหมาะสม'], ['unsafe', 'Feels unsafe', 'รู้สึกไม่ปลอดภัย'],
  ['impersonation', 'Pretending to be someone else', 'แอบอ้างเป็นคนอื่น'], ['other', 'Something else', 'เรื่องอื่น'],
] as const

export function ReportDialog({ open, onClose, targetType, targetId, label }: {
  open: boolean; onClose: () => void; targetType: 'user' | 'activity' | 'message'; targetId: string; label: string
}) {
  const { session } = useAuth()
  const toast = useToast()
  const { tx } = useI18n()
  const [reason, setReason] = useState<(typeof REASONS)[number][0]>('inappropriate')
  const [details, setDetails] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit() {
    if (!session) return
    setBusy(true); setError(null)
    const { error } = await supabase.from('reports').insert({
      reporter_id: session.user.id, target_type: targetType, target_id: targetId, reason, details: details.trim() || null,
    })
    setBusy(false)
    if (error) return setError(errorMessage(error))
    toast('success', tx('Report sent. A moderator will review it.', 'ส่งรายงานแล้ว ผู้ดูแลจะตรวจสอบ'))
    setDetails(''); onClose()
  }

  return (
    <Dialog open={open} onClose={onClose} title={tx(`Report ${label}`, `รายงาน ${label}`)}>
      <div className="flex flex-col gap-4">
        <p className="text-sm text-ink-2">{tx('Reports go to KBYOU moderators only. The person you report is not told who reported them.', 'รายงานจะส่งถึงผู้ดูแล KBYOU เท่านั้น ผู้ถูกรายงานจะไม่รู้ว่าใครเป็นผู้รายงาน')}</p>
        <Field label={tx('What is wrong?', 'เกิดอะไรขึ้น?')} htmlFor="reason">
          <Select id="reason" autoFocus value={reason} onChange={(e) => setReason(e.target.value as typeof reason)}>
            {REASONS.map(([v, l, lt]) => <option key={v} value={v}>{tx(l, lt)}</option>)}
          </Select>
        </Field>
        <Field label={tx('Details (optional)', 'รายละเอียด (ไม่บังคับ)')} htmlFor="details">
          <Textarea id="details" value={details} onChange={(e) => setDetails(e.target.value)} maxLength={1000} />
        </Field>
        {error && <ErrorNote message={error} />}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>{tx('Cancel', 'ยกเลิก')}</Button>
          <Button onClick={submit} busy={busy}>{tx('Send report', 'ส่งรายงาน')}</Button>
        </div>
      </div>
    </Dialog>
  )
}
