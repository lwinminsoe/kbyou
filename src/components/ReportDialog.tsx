import { useState } from 'react'
import { Button, ErrorNote, Field, Select, Textarea } from './ui'
import { Dialog } from './Dialog'
import { useToast } from './toast'
import { useAuth } from '../lib/auth'
import { errorMessage, supabase } from '../lib/supabase'

const REASONS = [
  ['spam', 'Spam or advertising'], ['harassment', 'Harassment or bullying'], ['inappropriate', 'Inappropriate content'],
  ['unsafe', 'Feels unsafe'], ['impersonation', 'Pretending to be someone else'], ['other', 'Something else'],
] as const

export function ReportDialog({ open, onClose, targetType, targetId, label }: {
  open: boolean; onClose: () => void; targetType: 'user' | 'activity' | 'message'; targetId: string; label: string
}) {
  const { session } = useAuth()
  const toast = useToast()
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
    toast('success', 'Report sent. A moderator will review it.')
    setDetails(''); onClose()
  }

  return (
    <Dialog open={open} onClose={onClose} title={`Report ${label}`}>
      <div className="flex flex-col gap-4">
        <p className="text-sm text-ink-2">Reports go to KBYOU moderators only. The person you report is not told who reported them.</p>
        <Field label="What is wrong?" htmlFor="reason">
          <Select id="reason" value={reason} onChange={(e) => setReason(e.target.value as typeof reason)}>
            {REASONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </Select>
        </Field>
        <Field label="Details (optional)" htmlFor="details">
          <Textarea id="details" value={details} onChange={(e) => setDetails(e.target.value)} maxLength={1000} />
        </Field>
        {error && <ErrorNote message={error} />}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={submit} busy={busy}>Send report</Button>
        </div>
      </div>
    </Dialog>
  )
}
