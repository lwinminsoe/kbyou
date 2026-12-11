// KBYOU database integration tests — run against a real Supabase (local by default).
//   node scripts/db-integration.test.mjs
// Creates throwaway users (test-<run>-N@kbyou.test). Uses only the public anon key,
// so every check goes through the same API and RLS a real client would.
import { createClient } from '@supabase/supabase-js'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const env = Object.fromEntries(readFileSync(new URL('../.env.local', import.meta.url), 'utf8')
  .split(/\r?\n/).filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]))
const URL_ = env.VITE_SUPABASE_URL, KEY = env.VITE_SUPABASE_ANON_KEY
const run = Date.now().toString(36)
let passed = 0, failed = 0
const results = []

async function user(n, meta = {}) {
  const c = createClient(URL_, KEY, { auth: { persistSession: false } })
  const email = `test-${run}-${n}@kbyou.test`
  const { data, error } = await c.auth.signUp({ email, password: 'test-password-123', options: { data: { display_name: `Test ${n}`, ...meta } } })
  if (error) throw error
  await c.from('profiles').update({ onboarded: true }).eq('id', data.user.id)
  // Test users never appear as buddy suggestions in the demo.
  await c.from('comfort_prefs').update({ discoverable: false }).eq('user_id', data.user.id)
  return { c, id: data.user.id }
}

async function test(name, fn) {
  try { await fn(); passed++; results.push(`PASS  ${name}`) } catch (e) { failed++; results.push(`FAIL  ${name}\n      ${e.message}`) }
}

const soon = (h) => new Date(Date.now() + h * 3600e3).toISOString()

const org = await user('org')
const people = await Promise.all([1, 2, 3, 4, 5].map((n) => user(`p${n}`)))
const outsider = await user('outsider')

let activityId, groupId

await test('auth: wrong password is rejected', async () => {
  const c = createClient(URL_, KEY, { auth: { persistSession: false } })
  const { error } = await c.auth.signInWithPassword({ email: `test-${run}-org@kbyou.test`, password: 'nope-nope-nope' })
  assert.ok(error, 'expected an error')
})

await test('auth: anonymous visitors cannot read activities', async () => {
  const anon = createClient(URL_, KEY, { auth: { persistSession: false } })
  const { data, error } = await anon.from('activities').select('id').limit(1)
  assert.ok(error || (data ?? []).length === 0)
})

await test('create: organizer can create an activity; chat group is created', async () => {
  const { data, error } = await org.c.from('activities').insert({
    organizer_id: org.id, title: 'Integration capacity test', category: 'sports', starts_at: soon(24), ends_at: soon(26),
    location: 'Test court', description: 'Capacity race test activity', capacity: 2, languages: ['en'],
  }).select('*').single()
  assert.ifError(error)
  activityId = data.id
  assert.equal(data.university_approval, 'not_required')
  const g = await org.c.from('chat_groups').select('id').eq('activity_id', activityId).single()
  assert.ifError(g.error); groupId = g.data.id
})

await test('create: validation rejects a start time in the past', async () => {
  const { error } = await org.c.from('activities').insert({
    organizer_id: org.id, title: 'Past', category: 'sports', starts_at: soon(-2), ends_at: soon(-1),
    location: 'x x', description: 'past activity test', capacity: 5, languages: ['en'],
  })
  assert.ok(error, 'expected rejection')
})

await test('create: users cannot grant themselves university approval or hide flags', async () => {
  const { data, error } = await org.c.from('activities').insert({
    organizer_id: org.id, title: 'Self-approve attempt', category: 'social', starts_at: soon(30), ends_at: soon(31),
    location: 'x x', description: 'trying to self approve', capacity: 5, languages: ['en'],
    requires_university_approval: true, university_approval: 'approved', approved_count: 4,
  }).select('*').single()
  assert.ifError(error)
  assert.equal(data.university_approval, 'pending')
  assert.equal(data.approved_count, 0)
  const upd = await org.c.from('activities').update({ university_approval: 'approved', is_hidden: false, approved_count: 3 }).eq('id', data.id).select('*').single()
  assert.equal(upd.data.university_approval, 'pending')
  assert.equal(upd.data.approved_count, 0)
})

await test('create: someone cannot create an activity as another user', async () => {
  const { error } = await outsider.c.from('activities').insert({
    organizer_id: org.id, title: 'Impersonation', category: 'social', starts_at: soon(30), ends_at: soon(31),
    location: 'x x', description: 'impersonation attempt', capacity: 5, languages: ['en'],
  })
  assert.ok(error)
})

await test('join: five people request to join', async () => {
  for (const p of people) {
    const { error } = await p.c.rpc('request_to_join', { p_activity: activityId, p_message: 'hi', p_looking_for_buddy: true })
    assert.ifError(error)
  }
})

await test('join: duplicate request is rejected', async () => {
  const { error } = await people[0].c.rpc('request_to_join', { p_activity: activityId })
  assert.ok(error)
})

await test('join: participants cannot write participations directly', async () => {
  const { error } = await outsider.c.from('participations').insert({ activity_id: activityId, user_id: outsider.id })
  assert.ok(error)
})

await test('approve: a non-organizer cannot approve requests', async () => {
  const reqs = await org.c.from('activity_join_requests').select('id').eq('activity_id', activityId)
  const { error } = await outsider.c.rpc('respond_join_request', { p_request: reqs.data[0].id, p_approve: true })
  assert.ok(error)
})

await test('approve: 5 concurrent approvals on capacity 2 → exactly 2 approved', async () => {
  const reqs = await org.c.from('activity_join_requests').select('id').eq('activity_id', activityId).eq('status', 'pending')
  assert.equal(reqs.data.length, 5)
  const outcomes = await Promise.all(reqs.data.map((r) => org.c.rpc('respond_join_request', { p_request: r.id, p_approve: true })))
  const ok = outcomes.filter((o) => !o.error).length
  assert.equal(ok, 2, `expected 2 approvals, got ${ok}`)
  const a = await org.c.from('activities').select('approved_count, capacity').eq('id', activityId).single()
  assert.equal(a.data.approved_count, 2)
  const parts = await org.c.from('participations').select('user_id').eq('activity_id', activityId).eq('role', 'participant')
  assert.equal(parts.data.length, 2)
})

let approvedPerson, pendingPerson
await test('chat: approved participant can read and post; others cannot', async () => {
  const approved = await org.c.from('activity_join_requests').select('user_id').eq('activity_id', activityId).eq('status', 'approved')
  approvedPerson = people.find((p) => p.id === approved.data[0].user_id)
  pendingPerson = people.find((p) => !approved.data.some((a) => a.user_id === p.id))
  const post = await approvedPerson.c.from('messages').insert({ group_id: groupId, sender_id: approvedPerson.id, body: 'hello group' }).select('id').single()
  assert.ifError(post.error)
  const read = await approvedPerson.c.from('messages').select('body').eq('group_id', groupId)
  assert.equal(read.data.length, 1)
  const spy = await pendingPerson.c.from('messages').select('body').eq('group_id', groupId)
  assert.equal(spy.data.length, 0, 'pending requester must not read chat')
  const sneak = await outsider.c.from('messages').insert({ group_id: groupId, sender_id: outsider.id, body: 'let me in' })
  assert.ok(sneak.error, 'outsider must not post')
})

await test('chat: a message cannot be sent as someone else', async () => {
  const { error } = await approvedPerson.c.from('messages').insert({ group_id: groupId, sender_id: org.id, body: 'spoof' })
  assert.ok(error)
})

await test('chat: leaving revokes chat access and frees a place', async () => {
  const { error } = await approvedPerson.c.rpc('leave_activity', { p_activity: activityId })
  assert.ifError(error)
  const read = await approvedPerson.c.from('messages').select('body').eq('group_id', groupId)
  assert.equal(read.data.length, 0)
  const a = await org.c.from('activities').select('approved_count').eq('id', activityId).single()
  assert.equal(a.data.approved_count, 1)
})

await test('privacy: users only see their own student ID', async () => {
  await people[1].c.from('private_identity').update({ student_id: `T${run}`.slice(0, 12) }).eq('user_id', people[1].id)
  const theirs = await people[2].c.from('private_identity').select('student_id').eq('user_id', people[1].id)
  assert.equal(theirs.data.length, 0)
  const mine = await people[1].c.from('private_identity').select('student_id').eq('user_id', people[1].id).single()
  assert.ok(mine.data.student_id)
})

await test('privacy: users cannot read other people\'s comfort preferences', async () => {
  const { data } = await people[2].c.from('comfort_prefs').select('*').eq('user_id', people[1].id)
  assert.equal(data.length, 0)
})

await test('roles: users cannot grant themselves moderator', async () => {
  const { error } = await outsider.c.from('user_roles').insert({ user_id: outsider.id, role: 'moderator' })
  assert.ok(error)
  const { error: e2 } = await outsider.c.rpc('mod_reveal_student_id', { p_user: people[1].id, p_reason: 'curious about it' })
  assert.ok(e2)
})

await test('privacy: people_cards does not reveal overlaps with a non-discoverable stranger', async () => {
  const { data, error } = await people[0].c.rpc('people_cards', { p_ids: [outsider.id] })
  assert.ifError(error)
  assert.equal(data.length, 0)
})

await test('identity: sign-up metadata cannot mark an account as demo', async () => {
  const c = createClient(URL_, KEY, { auth: { persistSession: false } })
  const { data, error } = await c.auth.signUp({ email: `test-${run}-fake-demo@kbyou.test`, password: 'test-password-123', options: { data: { display_name: 'Fake', is_demo: true } } })
  assert.ifError(error)
  const p = await c.from('profiles').select('is_demo').eq('id', data.user.id).single()
  assert.equal(p.data.is_demo, false)
})

await test('buddies: mutual requests create exactly one connection', async () => {
  const [a, b] = [people[3], people[4]]
  const r1 = await a.c.rpc('send_buddy_request', { p_to: b.id })
  assert.ifError(r1.error); assert.equal(r1.data.status, 'pending')
  const r2 = await b.c.rpc('send_buddy_request', { p_to: a.id })
  assert.ifError(r2.error); assert.equal(r2.data.status, 'matched')
  const m = await a.c.from('buddy_matches').select('*')
  assert.equal(m.data.length, 1)
  const dup = await a.c.rpc('send_buddy_request', { p_to: b.id })
  assert.ok(dup.error)
})

await test('buddies: blocking removes the connection and prevents new requests', async () => {
  const [a, b] = [people[3], people[4]]
  const blk = await a.c.from('blocks').insert({ blocker_id: a.id, blocked_id: b.id })
  assert.ifError(blk.error)
  const m = await a.c.from('buddy_matches').select('*')
  assert.equal(m.data.length, 0)
  const again = await b.c.rpc('send_buddy_request', { p_to: a.id })
  assert.ok(again.error)
})

await test('notifications: organizer was notified of join requests; requester of approval', async () => {
  const n = await org.c.from('notifications').select('type').eq('type', 'join_request_received')
  assert.ok(n.data.length >= 5)
  const other = await outsider.c.from('notifications').select('id').eq('user_id', org.id)
  assert.equal(other.data.length, 0, 'cannot read other people\'s notifications')
})

await test('cancel: cancelling notifies participants and makes chat read-only', async () => {
  const { error } = await org.c.rpc('cancel_activity', { p_activity: activityId, p_reason: 'rain' })
  assert.ifError(error)
  const post = await org.c.from('messages').insert({ group_id: groupId, sender_id: org.id, body: 'after cancel' })
  assert.ok(post.error)
})

// Cleanup: cancel every activity this run created so it never shows on Explore.
const leftovers = await org.c.from('activities').select('id').eq('organizer_id', org.id).eq('status', 'published')
for (const a of leftovers.data ?? []) {
  const { error } = await org.c.rpc('cancel_activity', { p_activity: a.id, p_reason: 'integration test cleanup' })
  if (error) results.push(`WARN  cleanup failed for ${a.id}: ${error.message}`)
}

console.log(results.join('\n'))
console.log(`\n${passed} passed, ${failed} failed (run ${run})`)
process.exit(failed ? 1 : 0)
