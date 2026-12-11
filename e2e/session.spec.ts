import { test, expect } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { signIn } from './helpers'

test.beforeEach(async ({}, info) => test.skip(info.project.name !== 'desktop', 'desktop only'))

test('profile loads for a demo user, including after a hard refresh', async ({ page }) => {
  await signIn(page, 'kenji@demo.kbyou.app')
  await page.goto('/app/profile')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'About you' })).toBeVisible()
})

test('a session for a deleted account ends on sign-in with an explanation (no endless loading)', async ({ page }) => {
  const email = `ghost-${Date.now()}@kbyou.test`
  await page.goto('/auth')
  await page.getByRole('tab', { name: 'Create account' }).click()
  await page.locator('#name').fill('Ghost')
  await page.locator('#email').fill(email)
  await page.locator('#password').fill('ghost-password-123')
  await page.locator('form button[type=submit]').click()
  await expect(page).toHaveURL(/onboarding/)
  execFileSync('docker', ['exec', 'supabase_db_kbyou', 'psql', '-U', 'postgres', '-c', `delete from auth.users where email='${email}'`])
  await page.goto('/app/profile')
  await expect(page).toHaveURL(/\/auth/)
  await expect(page.getByRole('status').filter({ hasText: 'no longer exists' })).toBeVisible()
})

test('a failed profile request shows an actionable error, and Try again recovers', async ({ page }) => {
  await signIn(page, 'kenji@demo.kbyou.app')
  let fail = true
  await page.route('**/rest/v1/profiles?*', (route) => (fail ? route.abort('failed') : route.continue()))
  await page.goto('/app/profile')
  await expect(page.getByRole('heading', { name: 'We could not load your account' })).toBeVisible()
  await expect(page.getByText(/Cannot reach the server/)).toBeVisible()
  fail = false
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByRole('heading', { name: 'About you' })).toBeVisible()
})

test('repeated SIGNED_IN for the same user (tab refocus) keeps the interface and form state', async ({ page }) => {
  await signIn(page, 'kenji@demo.kbyou.app')
  await page.goto('/app/create')
  await page.locator('#title').fill('Half-written activity')
  await page.locator('#location').fill('Library steps')
  // Supabase emits SIGNED_IN again when a tab regains focus; simulate it with a same-user sign-in.
  await page.evaluate(async (pw) => {
    const sb = (window as unknown as { __kbyouSupabase: { auth: { signInWithPassword: (x: object) => Promise<unknown> } } }).__kbyouSupabase
    await sb.auth.signInWithPassword({ email: 'kenji@demo.kbyou.app', password: pw })
  }, (await import('./helpers')).demoPassword('kenji@demo.kbyou.app'))
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await page.waitForTimeout(1500)
  await expect(page.locator('#title')).toHaveValue('Half-written activity')
  await expect(page.locator('#location')).toHaveValue('Library steps')
})

test('a slow response for a previous user never replaces the current user (stale result)', async ({ page }) => {
  const MALI = '11111111-1111-4111-8111-000000000001'
  const { demoPassword } = await import('./helpers')
  await page.goto('/auth')
  // Delay only Mali's profile request so it resolves after Kenji is already signed in.
  await page.route(`**/rest/v1/profiles?*id=eq.${MALI}*`, async (route) => { await new Promise((r) => setTimeout(r, 3000)); await route.continue() })
  await page.evaluate(async ({ a, b }) => {
    const sb = (window as unknown as { __kbyouSupabase: { auth: { signInWithPassword: (x: object) => Promise<unknown> } } }).__kbyouSupabase
    await sb.auth.signInWithPassword({ email: 'mali@demo.kbyou.app', password: a })
    await new Promise((r) => setTimeout(r, 300))
    await sb.auth.signInWithPassword({ email: 'kenji@demo.kbyou.app', password: b })
  }, { a: demoPassword('mali@demo.kbyou.app'), b: demoPassword('kenji@demo.kbyou.app') })
  // Stay inside the running app (no reload): a reload would hide the bug by starting fresh.
  await expect(page).toHaveURL(/\/app/)
  await page.waitForTimeout(4000) // let Mali's delayed response arrive
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Kenji')
  await page.getByRole('link', { name: 'Profile' }).click()
  await expect(page.locator('#dn')).toHaveValue('Kenji (Demo)')
})
