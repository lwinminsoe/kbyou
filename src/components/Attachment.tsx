import { useEffect, useState } from 'react'
import { FileText, FileX } from 'lucide-react'
import { useI18n } from '../lib/i18n'
import { supabase } from '../lib/supabase'

export type Attachment = { id: string; storage_path: string; file_name: string; mime_type: string; size_bytes: number }

// Signed links cannot be revoked once issued, so keep them short-lived; each mount requests a fresh one.
export const SIGNED_URL_SECONDS = 300

/** Private files are shown through short-lived signed URLs, never public links. */
export function AttachmentView({ a }: { a: Attachment }) {
  const { tx } = useI18n()
  const [state, setState] = useState<{ path: string; url: string | null } | null>(null)
  useEffect(() => {
    let live = true
    supabase.storage.from('chat-attachments').createSignedUrl(a.storage_path, SIGNED_URL_SECONDS)
      .then(({ data }) => { if (live) setState({ path: a.storage_path, url: data?.signedUrl ?? null }) })
    return () => { live = false }
  }, [a.storage_path])
  if (!state || state.path !== a.storage_path) return <span className="mb-1 block text-[13px] opacity-70">{tx('Loading', 'กำลังโหลด')} {a.file_name}…</span>
  if (!state.url) return (
    <span className="mb-1.5 flex items-center gap-2 rounded-xl bg-sand px-3 py-2 text-[13px] text-ink-2">
      <FileX className="size-4 shrink-0" aria-hidden />{tx('File no longer available', 'ไฟล์นี้ไม่สามารถเปิดได้แล้ว')}: {a.file_name}
    </span>
  )
  const url = state.url
  if (a.mime_type.startsWith('image/')) return <img src={url} alt={a.file_name} className="mb-1.5 max-h-72 rounded-xl" loading="lazy" />
  if (a.mime_type.startsWith('video/')) return <video src={url} controls aria-label={a.file_name} className="mb-1.5 max-h-72 rounded-xl" />
  return (
    <a href={url} target="_blank" rel="noreferrer" className="mb-1.5 flex items-center gap-2 rounded-xl bg-sand px-3 py-2 text-ink underline-offset-2 hover:underline">
      <FileText className="size-4" aria-hidden />{a.file_name} <span className="text-[12px] text-ink-3">({Math.ceil(a.size_bytes / 1024)} KB)</span>
    </a>
  )
}
