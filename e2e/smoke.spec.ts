import { test, expect, type Browser, type Page } from '@playwright/test'
import { demoPassword, signIn } from './helpers'

// Release smoke: the five demo journeys, end to end, on desktop AND mobile.
// Run on a fresh `db reset` + `demo:credentials`, once per project (it changes demo data):
//   npx playwright test e2e/smoke.spec.ts --project=desktop   (reset)   --project=mobile
const BADMINTON = '22222222-2222-4222-8222-000000000001' // organized by Ploy (Demo)

test.describe.configure({ mode: 'serial' })

const visible = (page: Page, name: string | RegExp, role: 'button' | 'link' = 'button') =>
  page.getByRole(role, { name }).filter({ visible: true }).first()

async function as(browser: Browser, email: string) {
  const ctx = await browser.newContext({ viewport: test.info().project.use.viewport ?? undefined, isMobile: test.info().project.use.isMobile, hasTouch: test.info().project.use.hasTouch, userAgent: test.info().project.use.userAgent })
  const page = await ctx.newPage()
  await signIn(page, email)
  return { page, close: () => ctx.close() }
}

const stamp = Date.now().toString(36)

// Tagged @smoke: run on its own (fresh DB) — scripts/release-check.mjs excludes it from the general suites.
test.describe('release smoke @smoke', () => {

test('sign-in: wrong password is refused with a message; correct password opens Explore', async ({ page }) => {
  await page.goto('/auth')
  await page.locator('#email').fill('kenji@demo.kbyou.app')
  await page.locator('#password').fill('definitely-not-the-password')
  await page.locator('form button[type=submit]').click()
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page).toHaveURL(/\/auth/)
  await page.locator('#password').fill(demoPassword('kenji@demo.kbyou.app'))
  await page.locator('form button[type=submit]').click()
  await expect(page).toHaveURL(/\/app/)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Kenji')
  // Session survives a reload.
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Kenji')
})

test('activity registration: request to join, organizer approves, member is in', async ({ page, browser }) => {
  await signIn(page, 'kenji@demo.kbyou.app')
  await page.goto(`/app/activity/${BADMINTON}`)
  await visible(page, 'Request to join').click()
  const dialog = page.getByRole('dialog', { name: /Ask to join/ })
  await expect(dialog).toBeVisible()
  await page.locator('#join-msg').fill(`Smoke ${stamp}: first time playing doubles`)
  await dialog.getByRole('button', { name: 'Send request' }).click()
  await expect(page.getByText('Request sent. The organizer has been notified.')).toBeVisible()
  await expect(page.getByText(/waiting for organizer/).filter({ visible: true }).first()).toBeVisible()

  const ploy = await as(browser, 'ploy@demo.kbyou.app')
  await ploy.page.goto(`/app/activity/${BADMINTON}`)
  const row = ploy.page.getByRole('listitem').filter({ hasText: `Smoke ${stamp}` })
  await row.getByRole('button', { name: 'Approve' }).click()
  await expect(ploy.page.getByText('Approved — they can now see the group chat.')).toBeVisible()
  await ploy.close()

  await page.reload()
  await expect(page.getByText("You're in").filter({ visible: true }).first()).toBeVisible()
  // The joined state (with "Go together" rows) must not scroll sideways on a phone.
  await page.waitForLoadState('networkidle')
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
  await page.goto('/app/plans')
  await expect(page.getByText('Sunset badminton doubles').filter({ visible: true }).first()).toBeVisible()
})

test('group chat: approved member and organizer exchange messages live; report goes to moderators', async ({ page, browser }) => {
  await signIn(page, 'kenji@demo.kbyou.app')
  await page.goto(`/app/activity/${BADMINTON}`)
  await visible(page, 'Open group chat', 'link').click()
  await expect(page.getByText('Live')).toBeVisible()

  const ploy = await as(browser, 'ploy@demo.kbyou.app')
  await ploy.page.goto(page.url())
  await expect(ploy.page.getByText('Live')).toBeVisible()

  const hello = `Hi all, Kenji here (${stamp})`
  await page.locator('#composer').fill(hello)
  await page.getByRole('button', { name: 'Send', exact: true }).click()
  await expect(ploy.page.getByText(hello)).toBeVisible({ timeout: 10_000 })

  const reply = `Welcome Kenji, rackets provided (${stamp})`
  await ploy.page.locator('#composer').fill(reply)
  await ploy.page.keyboard.press('Enter')
  await expect(page.getByText(reply)).toBeVisible({ timeout: 10_000 })
  await ploy.close()

  // The report control is visible and usable without hover (touch screens).
  const report = page.getByRole('button', { name: 'Report message from Ploy (Demo)' }).last()
  await expect(report).toBeVisible()
  await report.click()
  const dlg = page.getByRole('dialog', { name: /Report message/ })
  await dlg.locator('#reason').selectOption('spam')
  await dlg.locator('#details').fill(`Smoke ${stamp}: testing the moderator queue`)
  await dlg.getByRole('button', { name: 'Send report' }).click()
  await expect(page.getByText('Report sent. A moderator will review it.')).toBeVisible()

  // Reload: messages persist.
  await page.reload()
  await expect(page.getByText(hello)).toBeVisible()
})

test('moderation: moderator sees the reported message, hides it, and members no longer see it', async ({ page, browser }) => {
  await signIn(page, 'mod@demo.kbyou.app')
  await page.goto('/app/moderation')
  const card = page.getByRole('listitem').filter({ hasText: `Smoke ${stamp}: testing the moderator queue` })
  await expect(card).toBeVisible()
  await expect(card.getByText(/Welcome Kenji, rackets provided/)).toBeVisible()
  await card.getByRole('button', { name: 'Hide message' }).click()
  await expect(page.getByText('Done.')).toBeVisible()
  await card.getByLabel('Resolution note').fill('Hidden during smoke test')
  await card.getByRole('button', { name: 'Resolve', exact: true }).click()
  await expect(page.getByText('Report resolved.')).toBeVisible()
  await page.getByRole('tab', { name: 'Audit log' }).click()
  await expect(page.getByText('hide message', { exact: true }).first()).toBeVisible()

  const kenji = await as(browser, 'kenji@demo.kbyou.app')
  await kenji.page.goto(`/app/activity/${BADMINTON}`)
  await visible(kenji.page, 'Open group chat', 'link').click()
  await expect(kenji.page.getByText(`Hi all, Kenji here (${stamp})`)).toBeVisible()
  await expect(kenji.page.getByText(`Welcome Kenji, rackets provided (${stamp})`)).toHaveCount(0)
  await kenji.close()
})

test('buddy matching: explainable suggestions, connect, and accepting an incoming request', async ({ page }) => {
  await signIn(page, 'mali@demo.kbyou.app')
  await page.goto('/app/buddies')
  await expect(page.getByRole('heading', { name: 'Suggested for you' })).toBeVisible()
  const sofia = page.getByRole('listitem').filter({ hasText: 'Sofia (Demo)' }).first()
  await expect(sofia.getByText('You both')).toBeVisible() // the "why" is shown, not a score
  await sofia.getByRole('button', { name: 'Accept' }).click()
  const moment = page.getByRole('dialog', { name: /connected/ })
  await expect(moment).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(moment).toBeHidden()
  await expect(page.locator('section[aria-labelledby=mine]').getByText('Sofia (Demo)').first()).toBeVisible()

  const suggestion = page.locator('section[aria-labelledby=suggested] li').first()
  await expect(suggestion).toBeVisible()
  await suggestion.getByRole('button', { name: 'Connect' }).click()
  await expect(page.getByText(/Request sent to|connected/).first()).toBeVisible()
})
})
