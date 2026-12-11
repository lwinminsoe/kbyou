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
