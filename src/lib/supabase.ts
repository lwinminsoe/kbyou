import { createClient } from '@supabase/supabase-js'
import type { Database } from './database.types'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const supabaseConfigured = Boolean(url && anonKey)

export const supabase = createClient<Database>(url ?? 'http://127.0.0.1:54421', anonKey ?? 'missing-anon-key', {
  auth: { persistSession: true, autoRefreshToken: true },
})

export function publicFileUrl(bucket: 'avatars' | 'covers', path: string | null | undefined) {
  if (!path) return null
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl
}

/** Turns a Supabase/PostgREST error into a sentence a person can act on. */
export function errorMessage(err: unknown): string {
  if (!err) return 'Something went wrong. Please try again.'
  const e = err as { message?: string; code?: string }
  if (e.code === '23505' && !e.message?.startsWith('You')) return 'That already exists.'
  if (e.code === '42501' && e.message?.includes('row-level security')) return 'You do not have permission to do that.'
  if (e.message === 'Failed to fetch') return 'Cannot reach the server. Check your connection and try again.'
  return e.message || 'Something went wrong. Please try again.'
}
