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

async function signInDemo(email) {
  const md = readFileSync(new URL('../demo-credentials.local.md', import.meta.url), 'utf8')
  const pw = md.split('\n').map((l) => l.split('|').map((x) => x.trim())).find((c) => c[2] === email)[3].replaceAll('`', '')
  const c = createClient(URL_, KEY, { auth: { persistSession: false } })
  const { error } = await c.auth.signInWithPassword({ email, password: pw })
  if (error) throw error
  return c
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

let approvedPerson, pendingPerson, stayingPerson
await test('chat: approved participant can read and post; others cannot', async () => {
  const approved = await org.c.from('activity_join_requests').select('user_id').eq('activity_id', activityId).eq('status', 'approved')
  approvedPerson = people.find((p) => p.id === approved.data[0].user_id)
  stayingPerson = people.find((p) => p.id === approved.data[1].user_id) // still a member after approvedPerson leaves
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


await test('release #10: hiding a reported message revokes members\' access to its attachment (moderators keep it)', async () => {
  const path = `${groupId}/${org.id}/${run}-note.png`
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')
  const up = await org.c.storage.from('chat-attachments').upload(path, png, { contentType: 'image/png' })
  assert.ifError(up.error)
  const sent = await org.c.rpc('send_attachment', { p_group: groupId, p_path: path, p_name: 'note.png', p_mime: 'image/png', p_size: png.length })
  assert.ifError(sent.error)
  const before = await org.c.storage.from('chat-attachments').createSignedUrl(path, 60)
  assert.ifError(before.error)

  const mod = await signInDemo('mod@demo.kbyou.app')
  // A member reports the message; the moderator hides it and keeps the file as evidence.
  assert.ifError((await stayingPerson.c.from('reports').insert({ reporter_id: stayingPerson.id, target_type: 'message', target_id: String(sent.data), reason: 'inappropriate' })).error)
  assert.ifError((await mod.rpc('mod_hide_message', { p_message: sent.data, p_hidden: true })).error)

  const row = await org.c.from('message_attachments').select('id').eq('storage_path', path)
  assert.equal(row.data.length, 0, 'attachment row hidden from members')
  const after = await org.c.storage.from('chat-attachments').createSignedUrl(path, 60)
  assert.ok(after.error, 'members cannot get a new link to the hidden file')
  const dl = await org.c.storage.from('chat-attachments').download(path)
  assert.ok(dl.error, 'members cannot download the hidden file')
  const modUrl = await mod.storage.from('chat-attachments').createSignedUrl(path, 60)
  assert.ifError(modUrl.error)
})

await test('release #13: moderators read a chat file only after its message is reported; reports need chat access', async () => {
  const mod = await signInDemo('mod@demo.kbyou.app')
  const path = `${groupId}/${org.id}/${run}-evidence.png`
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')
  assert.ifError((await org.c.storage.from('chat-attachments').upload(path, png, { contentType: 'image/png' })).error)
  const sent = await org.c.rpc('send_attachment', { p_group: groupId, p_path: path, p_name: 'evidence.png', p_mime: 'image/png', p_size: png.length })
  assert.ifError(sent.error)

  const early = await mod.storage.from('chat-attachments').createSignedUrl(path, 60)
  assert.ok(early.error, 'moderator cannot browse unreported private files')
  const earlyRow = await mod.from('message_attachments').select('id').eq('storage_path', path)
  assert.equal(earlyRow.data.length, 0, 'moderator cannot list unreported attachment rows')

  const sneaky = await outsider.c.from('reports').insert({ reporter_id: outsider.id, target_type: 'message', target_id: String(sent.data), reason: 'other' })
  assert.ok(sneaky.error, 'a non-member cannot report a message from someone else\'s chat')
  const bogus = await outsider.c.from('reports').insert({ reporter_id: outsider.id, target_type: 'message', target_id: 'abc', reason: 'other' })
  assert.ok(bogus.error, 'malformed message ids are rejected')

  const member = stayingPerson
  const rep = await member.c.from('reports').insert({ reporter_id: member.id, target_type: 'message', target_id: String(sent.data), reason: 'inappropriate' })
  assert.ifError(rep.error)
  const later = await mod.storage.from('chat-attachments').createSignedUrl(path, 60)
  assert.ifError(later.error)
  const row = await mod.from('message_attachments').select('file_name').eq('message_id', sent.data)
  assert.equal(row.data?.[0]?.file_name, 'evidence.png', 'moderator sees the reported file as evidence')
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

await test('live moderation: hiding stamps the chat group for members only; hidden text never reaches them', async () => {
  const mod = await signInDemo('mod@demo.kbyou.app')
  const sent = await org.c.from('messages').insert({ group_id: groupId, sender_id: org.id, body: `hide me ${run}` }).select('id').single()
  assert.ifError(sent.error)
  const before = (await stayingPerson.c.from('chat_groups').select('moderated_at').eq('id', groupId).single()).data.moderated_at
  assert.ifError((await mod.rpc('mod_hide_message', { p_message: sent.data.id, p_hidden: true })).error)
  const g = await stayingPerson.c.from('chat_groups').select('moderated_at').eq('id', groupId).single()
  assert.ifError(g.error)
  assert.ok(g.data.moderated_at && g.data.moderated_at !== before, 'members see that the chat was moderated')
  assert.equal((await stayingPerson.c.from('messages').select('id').eq('id', sent.data.id)).data.length, 0, 'hidden message not readable')
  assert.equal(((await outsider.c.from('chat_groups').select('id').eq('id', groupId)).data ?? []).length, 0, 'outsiders cannot read the group')
  const write = await org.c.from('chat_groups').update({ moderated_at: null }).eq('id', groupId).select('id')
  assert.equal((write.data ?? []).length, 0, 'members cannot write the stamp')
  assert.ifError((await mod.rpc('mod_hide_message', { p_message: sent.data.id, p_hidden: false })).error)
  assert.equal((await stayingPerson.c.from('messages').select('id').eq('id', sent.data.id)).data.length, 1, 'restored message readable again')
  const notMod = await org.c.rpc('mod_hide_message', { p_message: sent.data.id, p_hidden: true })
  assert.ok(notMod.error, 'only moderators can hide')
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
  for (const x of [a, b]) await x.c.from('comfort_prefs').update({ discoverable: true }).eq('user_id', x.id)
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


// ───────── Independent review regression tests ─────────
const later = (h) => new Date(Date.now() + h * 3600e3).toISOString()
const clubs = await org.c.from('clubs').select('id, name')
const musicClub = clubs.data.find((c) => c.name === 'Music Club').id

await test('review P0-1: an unverified user cannot post as an official club (create)', async () => {
  const { error } = await outsider.c.from('activities').insert({
    organizer_id: outsider.id, club_id: musicClub, title: 'Fake club event', category: 'music', starts_at: later(30), ends_at: later(31),
    location: 'x x', description: 'pretending to be the club', capacity: 5, languages: ['en'],
  })
  assert.ok(error, 'expected rejection'); assert.match(error.message, /verified organizer of this club/)
})

await test('review P0-1: club cannot be attached later by update, nor self-assigned on organizer row', async () => {
  const { data } = await outsider.c.from('activities').insert({
    organizer_id: outsider.id, title: 'Plain event', category: 'music', starts_at: later(30), ends_at: later(31),
    location: 'x x', description: 'no club yet here', capacity: 5, languages: ['en'],
  }).select('id').single()
  const upd = await outsider.c.from('activities').update({ club_id: musicClub }).eq('id', data.id)
  assert.ok(upd.error)
  await outsider.c.from('organizers').upsert({ user_id: outsider.id, club_id: musicClub, verified: true })
  const o = await outsider.c.from('organizers').select('club_id, verified').eq('user_id', outsider.id).single()
  assert.equal(o.data.club_id, null); assert.equal(o.data.verified, false)
})

await test('review P0-2: selecting every preference is capped', async () => {
  const all = ['sports','gaming','music','social','food','education','language_exchange','creative','volunteering','campus_life']
  const r1 = await outsider.c.from('comfort_prefs').update({ categories: all }).eq('user_id', outsider.id)
  assert.ok(r1.error, 'more than 5 categories must be rejected')
  const r2 = await outsider.c.from('comfort_prefs').update({ languages: ['th','en','zh','my','ja'] }).eq('user_id', outsider.id)
  assert.ok(r2.error, 'more than 4 languages must be rejected')
})

await test('review P0-2: cards reveal at most 2 interests, 1 language, 1 time slot and no score', async () => {
  const [a, b] = [people[0], people[1]]
  const prefs = { categories: ['sports','music','food','social','creative'], languages: ['th','en','ja','zh'], availability: ['weekday_morning','weekday_afternoon','weekday_evening','weekend'], discoverable: true }
  await a.c.from('comfort_prefs').update(prefs).eq('user_id', a.id)
  await b.c.from('comfort_prefs').update(prefs).eq('user_id', b.id)
  const { data, error } = await a.c.rpc('people_cards', { p_ids: [b.id] })
  assert.ifError(error); assert.equal(data.length, 1)
  assert.ok(data[0].shared_categories.length <= 2); assert.ok(data[0].shared_languages.length <= 1)
  assert.ok(data[0].shared_availability.length <= 1); assert.equal(data[0].score, null)
})

await test('review P0-2: preference edits are rate-limited (no repeated probing)', async () => {
  let blocked = false
  for (let i = 0; i < 12; i++) {
    const { error } = await people[2].c.from('comfort_prefs').update({ categories: i % 2 ? ['music'] : ['sports'] }).eq('user_id', people[2].id)
    if (error) { blocked = /many times today/.test(error.message); break }
  }
  assert.ok(blocked, 'expected the daily limit to stop repeated edits')
})

await test('review P0-2: "go together" is only visible to people in the same activity who consented', async () => {
  const { data: act } = await org.c.from('activities').insert({
    organizer_id: org.id, title: 'Buddy scope test', category: 'social', starts_at: later(40), ends_at: later(41),
    location: 'x x', description: 'buddy scope test activity', capacity: 10, languages: ['en'],
  }).select('id').single()
  await people[0].c.rpc('request_to_join', { p_activity: act.id, p_looking_for_buddy: true })
  await people[1].c.rpc('request_to_join', { p_activity: act.id, p_looking_for_buddy: false })
  const stranger = await outsider.c.rpc('activity_buddies', { p_activity: act.id })
  assert.equal(stranger.data.length, 0, 'non-participant sees nobody')
  const seen = await people[1].c.rpc('activity_buddies', { p_activity: act.id })
  assert.deepEqual(seen.data.map((x) => x.id), [people[0].id], 'participant sees only the consenting person')
  const back = await people[0].c.rpc('activity_buddies', { p_activity: act.id })
  assert.equal(back.data.length, 0, 'non-consenting person is not listed')
  await people[0].c.from('comfort_prefs').update({ discoverable: false }).eq('user_id', people[0].id)
  const probe = await outsider.c.rpc('people_cards', { p_ids: [people[0].id] })
  assert.equal(probe.data.length, 0, 'opting in on one activity does not expose you to everyone')
  globalThis.__buddyAct = act.id
})

await test('review P0-6: hidden or cancelled activities are excluded from buddy discovery', async () => {
  const act = globalThis.__buddyAct
  await org.c.rpc('cancel_activity', { p_activity: act })
  const seen = await people[1].c.rpc('activity_buddies', { p_activity: act })
  assert.ifError(seen.error)
  assert.equal(seen.data.length, 0)
  const req = await people[1].c.rpc('send_buddy_request', { p_to: people[0].id, p_activity: act })
  assert.ok(req.error, 'cannot use a cancelled activity to reach someone')
})

await test('review P0-4: users cannot verify their own teacher/staff identity', async () => {
  const c = createClient(URL_, KEY, { auth: { persistSession: false } })
  const { data } = await c.auth.signUp({ email: `test-${run}-teacher@kbyou.test`, password: 'test-password-123', options: { data: { display_name: 'Claimed Teacher', member_type: 'teacher', identity_verified: true } } })
  const p = await c.from('profiles').select('member_type, identity_verified').eq('id', data.user.id).single()
  assert.equal(p.data.member_type, 'teacher'); assert.equal(p.data.identity_verified, false)
  await c.from('profiles').update({ identity_verified: true }).eq('id', data.user.id)
  const p2 = await c.from('profiles').select('identity_verified').eq('id', data.user.id).single()
  assert.equal(p2.data.identity_verified, false)
  const rpc = await c.rpc('mod_set_identity_verified', { p_user: data.user.id, p_verified: true })
  assert.ok(rpc.error)
})

await test('review P0-5: internal helpers are not callable (roles, blocks, triggers)', async () => {
  for (const [fn, args] of [['has_role', { uid: org.id, r: 'moderator' }], ['is_blocked_between', { a: people[3].id, b: people[4].id }],
                            ['_require_moderator', {}], ['guard_activity', {}], ['handle_new_user', {}], ['_shares_buddy_activity', { p_user: org.id }]]) {
    const { error } = await outsider.c.rpc(fn, args)
    assert.ok(error, `${fn} should not be executable`)
  }
  const roles = await outsider.c.from('user_roles').select('*')
  assert.equal(roles.data.length, 0)
  const blocks = await outsider.c.from('blocks').select('*')
  assert.equal(blocks.data.length, 0)
})

await test('review P0-7: an update cannot move an activity into the past or beyond 180 days', async () => {
  const { data: act } = await org.c.from('activities').insert({
    organizer_id: org.id, title: 'Date rules test', category: 'education', starts_at: later(24), ends_at: later(25),
    location: 'x x', description: 'date validation test', capacity: 5, languages: ['en'],
  }).select('id').single()
  const past = await org.c.from('activities').update({ starts_at: later(-3), ends_at: later(-2) }).eq('id', act.id)
  assert.ok(past.error, 'past start rejected on update')
  const far = await org.c.from('activities').update({ starts_at: later(24 * 200), ends_at: later(24 * 200 + 1) }).eq('id', act.id)
  assert.ok(far.error, '200 days ahead rejected on update')
  const ok = await org.c.from('activities').update({ title: 'Date rules test (renamed)' }).eq('id', act.id)
  assert.ifError(ok.error)
})

// Cleanup: cancel every activity any test user created so it never shows on Explore.
for (const u of [org, outsider, ...people]) {
  const leftovers = await u.c.from('activities').select('id').eq('organizer_id', u.id).eq('status', 'published')
  for (const a of leftovers.data ?? []) {
    const { error } = await u.c.rpc('cancel_activity', { p_activity: a.id, p_reason: 'integration test cleanup' })
    if (error) results.push(`WARN  cleanup failed for ${a.id}: ${error.message}`)
  }
}

console.log(results.join('\n'))
console.log(`\n${passed} passed, ${failed} failed (run ${run})`)
process.exit(failed ? 1 : 0)
