// Post-deploy check of a HOSTED Supabase project, through the public API only (same path as the browser).
//   node scripts/hosted-verify.mjs <expected-project-ref>
// Reads VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY from .env.hosted.local and a demo password from the git-ignored
// demo-credentials.hosted.local.md. Prints PASS/FAIL lines only — never a key, token or password.
import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'node:fs'

const expectedRef = process.argv[2]
const env = Object.fromEntries(readFileSync(new URL('../.env.hosted.local', import.meta.url), 'utf8')
  .split(/\r?\n/).filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]))
const url = env.VITE_SUPABASE_URL, key = env.VITE_SUPABASE_ANON_KEY
const ref = new URL(url).hostname.split('.')[0]
if (!expectedRef || ref !== expectedRef) {
  console.error(`Refusing: .env.hosted.local points at "${ref}", expected "${expectedRef ?? '(none given)'}".`)
  process.exit(2)
}
if (key.startsWith('sb_secret_') || /service_role/.test(Buffer.from(key.split('.')[1] ?? '', 'base64').toString())) {
  console.error('Refusing: the key in .env.hosted.local is a secret/service-role key. Use the publishable (anon) key.')
  process.exit(2)
}

const md = readFileSync(new URL('../demo-credentials.hosted.local.md', import.meta.url), 'utf8')
const pw = (email) => md.split('\n').map((l) => l.split('|').map((c) => c.trim())).find((c) => c[2] === email)?.[3]?.replaceAll('`', '')
const client = () => createClient(url, key, { auth: { persistSession: false } })
let failed = 0
const check = async (name, fn) => {
  try { await fn(); console.log(`PASS  ${name}`) } catch (e) { failed++; console.log(`FAIL  ${name} — ${e.message}`) }
}
const ok = (cond, msg) => { if (!cond) throw new Error(msg) }

console.log(`Project ref: ${ref}`)
await check('anonymous visitors read no data', async () => {
  const { data, error } = await client().from('activities').select('id').limit(1)
  ok(error || (data ?? []).length === 0, 'anon could read activities')
})
await check('wrong password is rejected', async () => {
  const { error } = await client().auth.signInWithPassword({ email: 'mali@demo.kbyou.app', password: 'not-the-password-123' })
  ok(error, 'sign-in succeeded with a wrong password')
})

const a = client()
await check('demo member signs in', async () => {
  const { error } = await a.auth.signInWithPassword({ email: 'mali@demo.kbyou.app', password: pw('mali@demo.kbyou.app') })
  if (error) throw error
})
await check('seeded activities are visible to a signed-in member', async () => {
  const { data, error } = await a.from('activities').select('id').eq('status', 'published')
  if (error) throw error
  ok(data.length >= 5, `only ${data.length} activities`)
})
await check('latest migration is applied (moderator file access scoped to reports)', async () => {
  // A non-moderator gets false for a path that does not exist; the function must exist and be callable.
  const { data, error } = await a.rpc('can_read_attachment', { p_path: 'no-such/path' })
  if (error) throw error
  ok(data === false, 'unexpected result')
  const { error: e2 } = await a.from('reports').insert({ reporter_id: (await a.auth.getUser()).data.user.id, target_type: 'message', target_id: '999999999', reason: 'other' })
  ok(e2 && /own chats/.test(e2.message), 'report on an unknown message was not refused by migration 6')
})
await check('a write persists and is read back by a fresh session', async () => {
  const me = (await a.auth.getUser()).data.user.id
  const before = (await a.from('profiles').select('bio').eq('id', me).single()).data.bio
  const marker = `${before ?? ''}`.replace(/ \[hosted-check [a-z0-9]+\]$/, '') + ` [hosted-check ${Date.now().toString(36)}]`
  const up = await a.from('profiles').update({ bio: marker }).eq('id', me)
  if (up.error) throw up.error
  const b = client()
  const s = await b.auth.signInWithPassword({ email: 'mali@demo.kbyou.app', password: pw('mali@demo.kbyou.app') })
  if (s.error) throw s.error
  const read = (await b.from('profiles').select('bio').eq('id', me).single()).data.bio
  await a.from('profiles').update({ bio: before }).eq('id', me) // restore
  await b.auth.signOut()
  ok(read === marker, 'value not persisted')
})
await a.auth.signOut()
console.log(failed ? `\n${failed} check(s) failed` : '\nAll hosted checks passed')
process.exit(failed ? 1 : 0)
