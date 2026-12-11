import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { readFileSync } from 'node:fs'
import { signIn, settle } from './helpers'

const JAM = '22222222-2222-4222-8222-000000000003'
const BADMINTON = '22222222-2222-4222-8222-000000000001'
const env = Object.fromEntries(readFileSync(new URL('../.env.local', import.meta.url), 'utf8')
  .split(/\r?\n/).filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]))

// Behaviour checks run once, on desktop; layouts are covered by screens.spec.ts on both sizes.
test.beforeEach(async ({}, info) => test.skip(info.project.name !== 'desktop', 'desktop only'))

test.describe.configure({ mode: 'serial' })

test('moderator: non-moderators are redirected away from the dashboard', async ({ page }) => {
  await signIn(page, 'kenji@demo.kbyou.app')
  await page.goto('/app/moderation')
  await expect(page).toHaveURL(/\/app$/)
})

test('moderator: resolve report, set university approval, verify organizer, audited ID lookup', async ({ page }) => {
  await signIn(page, 'mod@demo.kbyou.app')
  await page.goto('/app/moderation')

  // Reports
  await expect(page.getByText('Street food walk after class')).toBeVisible()
  await page.getByLabel('Resolution note').fill('Budget is stated clearly; no action needed.')
  await page.getByRole('button', { name: 'Resolve', exact: true }).click()
  await expect(page.getByText('Report resolved.')).toBeVisible()
  await expect(page.getByText('No reports here')).toBeVisible()

  // University approval
  await page.getByRole('tab', { name: 'Activities' }).click()
  const mixer = page.getByLabel('University approval for Welcome mixer for new international students')
  await expect(mixer).toHaveValue('pending')
  await mixer.selectOption('approved')
  await expect(page.getByText('University approval updated.', { exact: false })).toBeVisible()
  await expect(mixer).toHaveValue('approved')

  // Organizer verification (Mali requested it in the seed)
  await page.getByRole('tab', { name: 'Verification' }).click()
  const maliRow = page.getByRole('listitem').filter({ hasText: 'Mali (Demo)' })
  await maliRow.getByRole('button', { name: 'Verify', exact: true }).click()
  await expect(page.getByText('Organizer verified.')).toBeVisible()

  // Student ID lookup requires a reason, then is logged
  await page.getByRole('tab', { name: 'Student ID lookup' }).click()
  await page.getByLabel('Find person by display name').fill('Mali')
  await page.getByRole('button', { name: 'Reveal student ID' }).first().click()
  await expect(page.getByRole('alert')).toContainText(/reason/i)
  await page.getByLabel('Reason for lookup (required, logged)').fill('Safety report follow-up (QA test)')
  await page.getByRole('button', { name: 'Reveal student ID' }).first().click()
  await expect(page.getByText('DEMO-650001')).toBeVisible()

  await page.getByRole('tab', { name: 'Audit log' }).click()
  await expect(page.getByText('reveal student id', { exact: true })).toBeVisible()
  await expect(page.getByText('university approval', { exact: true })).toBeVisible()
  await expect(page.getByText('verify organizer', { exact: true })).toBeVisible()
})

test('attachments: member uploads an image; invalid type rejected; file not publicly reachable', async ({ page }) => {
  await signIn(page, 'mali@demo.kbyou.app')
  await page.goto('/app/chats')
  await page.getByRole('link', { name: /coffee exchange/i }).click()
  await expect(page.getByText('Live')).toBeVisible()

  // 1×1 PNG
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')
  await page.locator('input[type=file]').setInputFiles({ name: 'table-map.png', mimeType: 'image/png', buffer: png })
  const img = page.getByRole('img', { name: 'table-map.png' })
  await expect(img).toBeVisible()
  const src = await img.getAttribute('src')
  expect(src).toContain('/object/sign/chat-attachments/')
  expect(src).toContain('token=')

  // The same object is not reachable through a public URL.
  const path = new URL(src!).pathname.split('/object/sign/chat-attachments/')[1]
  const pub = await page.request.get(`${env.VITE_SUPABASE_URL}/storage/v1/object/public/chat-attachments/${path}`)
  expect(pub.ok()).toBeFalsy()

  // Disallowed type
  await page.locator('input[type=file]').setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') })
  await expect(page.getByText(/Send images/)).toBeVisible()

  // Persistence across reload
  await page.reload()
  await expect(page.getByRole('img', { name: 'table-map.png' })).toBeVisible()
})

test('attachments: a non-member cannot read the group chat or its files', async ({ page }) => {
  await signIn(page, 'kenji@demo.kbyou.app')
  const groupId = await page.evaluate(async () => location.pathname) // placeholder to keep session
  expect(groupId).toContain('/app')
  // Kenji is not in the coffee exchange: its chat group is invisible to him.
  const res = await page.evaluate(async ({ url, key }) => {
    const token = JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => k.startsWith('sb-'))!)!).access_token
    const r = await fetch(`${url}/rest/v1/chat_groups?select=id,activity_id&activity_id=eq.22222222-2222-4222-8222-000000000002`, { headers: { apikey: key, Authorization: `Bearer ${token}` } })
    const groups = await r.json()
    const files = await fetch(`${url}/storage/v1/object/list/chat-attachments`, { method: 'POST', headers: { apikey: key, Authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify({ prefix: '', limit: 100 }) }).then((x) => x.json())
    return { groups, files }
  }, { url: env.VITE_SUPABASE_URL, key: env.VITE_SUPABASE_ANON_KEY })
  expect(res.groups).toEqual([])
  expect(Array.isArray(res.files) ? res.files.length : 0).toBe(0)
})

test('keyboard: skip link, nav, filters, join dialog with Esc and focus return', async ({ page }) => {
  await signIn(page, 'kenji@demo.kbyou.app')
  await page.goto('/app')
  await settle(page)
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#main')).toBeFocused()

  // Visible focus indicator on a filter chip, toggled with Space
  const chip = page.getByRole('button', { name: 'Sports' })
  await chip.focus()
  const outline = await chip.evaluate((el) => getComputedStyle(el).outlineStyle)
  expect(outline).not.toBe('none')
  await page.keyboard.press('Space')
  await expect(chip).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Space')
  await expect(chip).toHaveAttribute('aria-pressed', 'false')

  // Join dialog opens from keyboard, traps focus, Esc closes and focus returns to the trigger
  await page.goto(`/app/activity/${BADMINTON}`)
  const join = page.locator('aside').getByRole('button', { name: 'Request to join' })
  await join.focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog', { name: /Ask to join/ })
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Tab')
  expect(await page.evaluate(() => !!document.activeElement?.closest('dialog'))).toBeTruthy()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(join).toBeFocused()
})

test('keyboard: request to join and organizer approval without a mouse', async ({ page, browser }) => {
  await signIn(page, 'nat@demo.kbyou.app')
  await page.goto(`/app/activity/${JAM}`)
  await page.locator('aside').getByRole('button', { name: 'Request to join' }).focus()
  await page.keyboard.press('Enter')
  // The dialog puts focus straight into the message field.
  await expect(page.locator('#join-msg')).toBeFocused()
  await page.keyboard.type('Keyboard-only request (QA)')
  await page.getByRole('button', { name: 'Send request' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByText('Request sent. The organizer has been notified.')).toBeVisible()
  await expect(page.locator('aside').getByText(/waiting for organizer/)).toBeVisible()

  const ctx = await browser.newContext()
  const org = await ctx.newPage()
  await signIn(org, 'mali@demo.kbyou.app')
  await org.goto(`/app/activity/${JAM}`)
  const row = org.getByRole('listitem').filter({ hasText: 'Keyboard-only request (QA)' })
  await row.getByRole('button', { name: 'Approve' }).focus()
  await org.keyboard.press('Enter')
  await expect(org.getByText('Approved — they can now see the group chat.')).toBeVisible()
  await ctx.close()

  await page.reload()
  await expect(page.locator('aside').getByText("You're in")).toBeVisible()

  // Two accounts, one chat: the organizer's message reaches the newly approved member live.
  const ctx2 = await browser.newContext()
  const org2 = await ctx2.newPage()
  await signIn(org2, 'mali@demo.kbyou.app')
  await page.locator('aside').getByRole('link', { name: 'Open group chat' }).click()
  await expect(page.getByText('Live')).toBeVisible()
  await org2.goto(`/app/activity/${JAM}`)
  await org2.locator('aside').getByRole('link', { name: 'Open group chat' }).click()
  await expect(org2.getByText('Live')).toBeVisible()
  const text = `Welcome Nat! (${Date.now()})`
  await org2.locator('#composer').fill(text)
  await org2.keyboard.press('Enter')
  await expect(page.getByText(text)).toBeVisible({ timeout: 10000 })
  await ctx2.close()
})

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })
  test('transitions are effectively disabled and the buddy moment appears without movement', async ({ page }) => {
    await signIn(page, 'mali@demo.kbyou.app')
    expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true)
    const dur = await page.getByRole('button', { name: 'Sports' }).evaluate((el) => getComputedStyle(el).transitionDuration)
    expect(parseFloat(dur)).toBeLessThan(0.01)

    await page.goto('/app/buddies')
    const sofia = page.getByRole('listitem').filter({ hasText: 'Sofia (Demo)' }).first()
    await sofia.getByRole('button', { name: 'Accept' }).click()
    const moment = page.getByRole('dialog', { name: /connected/ })
    await expect(moment).toBeVisible()
    // With reduced motion the circles start in place: no horizontal travel.
    const t = await moment.locator('[data-half="me"]').evaluate((el) => getComputedStyle(el).transform)
    expect(t === 'none' || t === 'matrix(1, 0, 0, 1, 0, 0)').toBeTruthy()
    await page.screenshot({ path: 'docs/screenshots/desktop-18-buddy-moment-reduced-motion.png' })
    await page.keyboard.press('Escape')
    await expect(moment).toBeHidden()
  })
})

test('accessibility: no serious or critical axe violations on primary screens', async ({ page }) => {
  await signIn(page, 'mali@demo.kbyou.app')
  const screens = ['/app', `/app/activity/${BADMINTON}`, `/app/activity/${JAM}`, '/app/create', '/app/plans', '/app/buddies', '/app/chats', '/app/notifications', '/app/profile']
  const report: string[] = []
  for (const s of screens) {
    await page.goto(s)
    await settle(page)
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
    const bad = r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
    for (const v of bad) report.push(`${s}: ${v.id} (${v.impact}) — ${v.nodes.length} node(s): ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`)
  }
  for (const s of ['/', '/auth']) {
    const ctx2 = await page.context().browser()!.newContext()
    const p2 = await ctx2.newPage()
    await p2.goto(s); await settle(p2)
    const r = await new AxeBuilder({ page: p2 }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
    for (const v of r.violations.filter((x) => x.impact === 'serious' || x.impact === 'critical'))
      report.push(`${s}: ${v.id} (${v.impact}) — ${v.nodes.length} node(s): ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`)
    await ctx2.close()
  }
  console.log(report.join('\n') || 'axe: no serious/critical violations')
  expect(report, report.join('\n')).toEqual([])
})

test('photos: served locally (no Unsplash requests) and failed images fall back to the brand mark', async ({ page }) => {
  const external: string[] = []
  page.on('request', (r) => { if (/unsplash\.com/.test(r.url())) external.push(r.url()) })
  await page.route(/unsplash\.com/, (r) => r.abort())
  await signIn(page, 'mali@demo.kbyou.app')
  await settle(page)
  const loaded = await page.locator('[data-photo-state="loaded"]').count()
  expect(loaded).toBeGreaterThan(3)
  expect(external).toEqual([])

  // Every local photo fails → each shows the branded fallback, never a broken image.
  await page.route('**/photos/*.webp', (r) => r.abort())
  await page.goto('/app/buddies')
  await page.goto('/app')
  await settle(page)
  expect(await page.locator('[data-photo-state="error"]').count()).toBeGreaterThan(3)
  expect(await page.locator('[data-photo-state="loaded"]').count()).toBe(0)
  const broken = await page.locator('img').evaluateAll((imgs) => imgs.filter((i) => (i as HTMLImageElement).complete && (i as HTMLImageElement).naturalWidth === 0 && !(i as HTMLImageElement).src.startsWith('data:')).length)
  expect(broken).toBe(0)
})
