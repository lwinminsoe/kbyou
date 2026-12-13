import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'

// Password reset and auth-link handling against the LOCAL Supabase stack. Emails are read from its Mailpit inbox.
const env = Object.fromEntries(readFileSync(new URL('../.env.local', import.meta.url), 'utf8')
  .split(/\r?\n/).filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]))
const API = env.VITE_SUPABASE_URL as string
const MAILPIT = 'http://127.0.0.1:54424'
const run = Date.now().toString(36)

test.beforeEach(() => test.skip(test.info().project.name !== 'desktop', 'desktop only'))

async function newUser(tag: string, password: string) {
  const email = `reset-${run}-${tag}@kbyou.test`
  const c = createClient(API, env.VITE_SUPABASE_ANON_KEY, { auth: { persistSession: false } })
  const { data, error } = await c.auth.signUp({ email, password, options: { data: { display_name: `Reset ${tag}` } } })
  if (error) throw error
  await c.from('profiles').update({ onboarded: true }).eq('id', data.user!.id)
  await c.from('comfort_prefs').update({ discoverable: false }).eq('user_id', data.user!.id)
  return email
}

async function canSignIn(email: string, password: string) {
  const c = createClient(API, env.VITE_SUPABASE_ANON_KEY, { auth: { persistSession: false } })
  const { error } = await c.auth.signInWithPassword({ email, password })
  return !error
}

/** Newest reset link sent to this address (waits for delivery). Addresses are unique per run. */
async function resetLink(email: string) {
  for (let i = 0; i < 40; i++) {
    const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`)
    const list = ((await res.json()).messages ?? []) as { ID: string }[]
    if (list.length) {
      const msg = await (await fetch(`${MAILPIT}/api/v1/message/${list[0].ID}`)).json()
      const url = String(msg.Text ?? msg.HTML).match(/http:\/\/127\.0\.0\.1:\d+\/auth\/v1\/verify\?[^\s)"<]+/)?.[0]
      if (url) return url.replaceAll('&amp;', '&')
    }
    await new Promise((r) => setTimeout(r, 250))
  }
  throw new Error(`No reset email for ${email}`)
}

async function requestReset(page: Page, email: string) {
  await page.goto('/auth')
  await page.getByRole('button', { name: 'Forgot password?' }).click()
  await page.locator('#email').fill(email)
  await page.getByRole('button', { name: 'Send reset link' }).click()
  await expect(page.getByText(/If an account exists for/)).toBeVisible()
}

test('auth: asking for a reset does not reveal whether an account exists', async ({ page }) => {
  await requestReset(page, `nobody-${run}@kbyou.test`)
})

// The second test reuses the link the first one used, so these two run in order.
test.describe.serial('reset link', () => {
let usedLink = ''
test('auth: full password reset with the emailed link', async ({ page }) => {
  const email = await newUser('a', 'old-password-123')
  await requestReset(page, email)
  usedLink = await resetLink(email)

  await page.goto(usedLink)
  await expect(page).toHaveURL(/\/auth\/reset/)
  await page.reload() // the link details are gone from the URL now; the form must still be there
  await page.locator('#new-password').fill('short')
  await page.locator('#confirm-password').fill('short')
  await page.getByRole('button', { name: 'Save new password' }).click()
  await expect(page.getByRole('alert')).toContainText('at least 8')
  await page.locator('#new-password').fill('new-password-456')
  await page.locator('#confirm-password').fill('new-password-457')
  await page.getByRole('button', { name: 'Save new password' }).click()
  await expect(page.getByRole('alert')).toContainText('do not match')
  await page.locator('#confirm-password').fill('new-password-456')
  await page.getByRole('button', { name: 'Save new password' }).click()
  await expect(page.getByRole('heading', { name: 'Password changed' })).toBeVisible()
  await page.getByRole('button', { name: 'Continue to KBYOU' }).click()
  await expect(page).toHaveURL(/\/app/)

  expect(await canSignIn(email, 'new-password-456')).toBe(true)
  expect(await canSignIn(email, 'old-password-123')).toBe(false)
})

test('auth: a reset link that was already used shows a clear message, not the form', async ({ browser }) => {
  const page = await (await browser.newContext()).newPage()
  await page.goto(usedLink)
  await expect(page).toHaveURL(/\/auth\/reset/)
  await expect(page.getByRole('heading', { name: 'This link no longer works' })).toBeVisible()
  await expect(page.locator('#new-password')).toHaveCount(0)
  await page.getByRole('link', { name: 'Send a new link' }).click()
  await expect(page.getByRole('button', { name: 'Send reset link' })).toBeVisible()
})
})

test('auth: the reset page without a link never shows the form', async ({ page }) => {
  await page.goto('/auth/reset')
  await expect(page.getByRole('heading', { name: 'Open the link from your email' })).toBeVisible()
  await expect(page.locator('#new-password')).toHaveCount(0)
})

test('auth: an expired sign-up confirmation link is explained on the sign-in page', async ({ page }) => {
  await page.goto('/auth#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired')
  await expect(page.getByRole('alert')).toContainText('expired or was already used')
  await expect(page.locator('#email')).toBeVisible()
})

test('auth: an unconfirmed account can ask for the confirmation email again (server replies simulated)', async ({ page }) => {
  // Local sign-ups are auto-confirmed (as in production today), so the two server replies are simulated here.
  await page.route('**/auth/v1/token?grant_type=password', (r) => r.fulfill({
    status: 400, contentType: 'application/json',
    body: JSON.stringify({ code: 400, error_code: 'email_not_confirmed', msg: 'Email not confirmed' }),
  }))
  const email = `unconfirmed-${run}@kbyou.test`
  const resent: unknown[] = []
  await page.route('**/auth/v1/resend*', (r) => { resent.push(r.request().postDataJSON()); return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }) })
  await page.goto('/auth')
  await page.locator('#email').fill(email)
  await page.locator('#password').fill('whatever-123')
  await page.locator('form button[type=submit]').click()
  await expect(page.getByRole('alert')).toContainText('Confirm your email first')
  await page.getByRole('button', { name: 'Send the confirmation email again' }).click()
  await expect(page.getByText(/We sent a new confirmation link/)).toBeVisible()
  expect(resent).toHaveLength(1)
  expect(resent[0]).toMatchObject({ type: 'signup', email })
})
