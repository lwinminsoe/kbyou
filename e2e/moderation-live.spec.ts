import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { demoPassword, signIn } from './helpers'

// A message hidden by a moderator must leave chats that are already open, without a reload, and stay gone.
const env = Object.fromEntries(readFileSync(new URL('../.env.local', import.meta.url), 'utf8')
  .split(/\r?\n/).filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]))
const run = Date.now().toString(36)

test.beforeEach(() => test.skip(test.info().project.name !== 'desktop', 'desktop only'))
test.describe.configure({ mode: 'serial', timeout: 180_000 })

async function api(email: string): Promise<SupabaseClient> {
  const c = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY, { auth: { persistSession: false } })
  const { error } = await c.auth.signInWithPassword({ email, password: demoPassword(email) })
  if (error) throw error
  return c
}

async function send(c: SupabaseClient, groupId: string, body: string) {
  const { data: u } = await c.auth.getUser()
  const { data, error } = await c.from('messages').insert({ group_id: groupId, sender_id: u.user!.id, body }).select('id').single()
  if (error) throw error
  return data.id as number
}

// Signed in once for the whole file: the local auth rate limit is shared with the other suites.
let sofia: SupabaseClient, mod: SupabaseClient, mali: SupabaseClient, groupId: string
const leftovers: number[] = []
test.beforeAll(async () => {
  if (test.info().project.name !== 'desktop') return
  ;[sofia, mod, mali] = await Promise.all(['sofia', 'mod', 'mali'].map((n) => api(`${n}@demo.kbyou.app`)))
  // The seeded "Thai–English coffee exchange" group, where Mali and Sofia are both members.
  const { data: groups, error } = await sofia.from('chat_groups').select('id, activity:activities(title)')
  if (error) throw error
  groupId = (groups as unknown as { id: string; activity: { title: string } }[]).find((g) => g.activity.title.includes('coffee exchange'))!.id
})
// Keep the seeded chat clean for the screenshot suite that runs later in the same phase.
test.afterAll(async () => {
  for (const id of leftovers) await mod?.rpc('mod_hide_message', { p_message: id, p_hidden: true })
})

const LIVE = /members\s*·\s*Live$/

test('chat: a hidden message disappears live for members already viewing the chat', async ({ page }) => {
  await signIn(page, 'mali@demo.kbyou.app')
  await page.goto(`/app/chats/${groupId}`)
  await expect(page.getByText(LIVE)).toBeVisible({ timeout: 20_000 })

  // Count requests to the messages table from here on: one reload per moderation event, nothing on a timer.
  let messageFetches = 0
  page.on('request', (r) => { if (r.url().includes('/rest/v1/messages') && r.method() === 'GET') messageFetches++ })

  const bad = `please hide me ${run}`
  const badId = await send(sofia, groupId, bad)
  await expect(page.getByText(bad)).toBeVisible()

  await mod.rpc('mod_hide_message', { p_message: badId, p_hidden: true }).throwOnError()
  await expect(page.getByText(bad)).toHaveCount(0, { timeout: 15_000 })
  expect(messageFetches).toBe(1)

  // Normal messaging keeps working on the same connection.
  const ok = `still talking ${run}`
  leftovers.push(await send(sofia, groupId, ok))
  await expect(page.getByText(ok)).toBeVisible()

  // Stays hidden after a reload, and the member's own API access never returns it.
  await page.reload()
  await expect(page.getByText(ok)).toBeVisible()
  await expect(page.getByText(bad)).toHaveCount(0)
  expect((await mali.from('messages').select('id').eq('id', badId)).data).toEqual([])
})

// Covers whichever catch-up runs first after the network returns: the resubscribe reload or the polling fallback.
test('chat: after a dropped connection the chat catches up and does not bring hidden messages back', async ({ page }) => {
  await signIn(page, 'mali@demo.kbyou.app')
  await page.goto(`/app/chats/${groupId}`)
  await expect(page.getByText(LIVE)).toBeVisible({ timeout: 20_000 })
  const bad = `hidden while offline ${run}`
  const badId = await send(sofia, groupId, bad)
  await expect(page.getByText(bad)).toBeVisible()

  await page.context().setOffline(true)
  await expect(page.getByText(LIVE)).toHaveCount(0, { timeout: 60_000 }) // the connection really dropped
  await mod.rpc('mod_hide_message', { p_message: badId, p_hidden: true }).throwOnError()
  const missed = `sent while offline ${run}`
  leftovers.push(await send(sofia, groupId, missed))
  await page.context().setOffline(false)

  await expect(page.getByText(missed)).toBeVisible({ timeout: 60_000 })
  await expect(page.getByText(bad)).toHaveCount(0)
  await expect(page.getByText(LIVE)).toBeVisible({ timeout: 60_000 })
})
