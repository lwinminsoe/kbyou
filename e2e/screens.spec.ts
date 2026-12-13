import { test, expect, type Page } from '@playwright/test'
import { settle, signIn } from './helpers'

const JAM = '22222222-2222-4222-8222-000000000003'       // Mali organizes (pending requests)
const BADMINTON = '22222222-2222-4222-8222-000000000001' // Mali can request + "Go together"

async function shot(page: Page, name: string, project: string) {
  await settle(page)
  // Scroll through once so scroll-revealed sections and lazy photos are in their final state.
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)) }
    window.scrollTo(0, 0)
  })
  await settle(page)
  await page.screenshot({ path: `docs/screenshots/${project}-${name}.png`, fullPage: true })
}

test('signed-out screens', async ({ page }, info) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await shot(page, '01-landing', info.project.name)
  await page.goto('/auth')
  await shot(page, '02-auth', info.project.name)
})

test('onboarding (new account)', async ({ page }, info) => {
  await page.goto('/auth')
  await page.getByRole('tab', { name: 'Create account' }).click()
  await page.locator('#name').fill('Screenshot Tester')
  await page.locator('#email').fill(`shots-${Date.now()}-${info.project.name}@kbyou.test`)
  await page.locator('#password').fill(`pw-${Math.random().toString(36).slice(2)}-${Date.now()}`)
  await page.locator('form button[type=submit]').click()
  await expect(page).toHaveURL(/onboarding/)
  await shot(page, '03-onboarding-about', info.project.name)
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: /Music/ }).click()
  await page.getByRole('button', { name: /Language exchange/ }).click()
  await shot(page, '04-onboarding-interests', info.project.name)
})

test('member screens (Mali)', async ({ page }, info) => {
  const p = info.project.name
  await signIn(page, 'mali@demo.kbyou.app')
  await shot(page, '05-explore', p)
  await page.goto(`/app/activity/${BADMINTON}`)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/badminton/i)
  await shot(page, '06-activity-detail', p)
  await page.goto(`/app/activity/${JAM}`)
  await expect(page.getByRole('heading', { name: /Join requests/ })).toBeVisible()
  await shot(page, '07-activity-organizer', p)
  await page.goto('/app/create')
  await shot(page, '08-create-activity', p)
  await page.goto('/app/plans')
  await shot(page, '09-my-plans', p)
  await page.goto('/app/buddies')
  await expect(page.getByRole('heading', { name: 'Suggested for you' })).toBeVisible()
  await shot(page, '10-buddies', p)
  await page.goto('/app/chats')
  await shot(page, '11-chats', p)
  await page.getByRole('link', { name: /coffee exchange/i }).click()
  await expect(page.getByText(/Live|Refreshing/)).toBeVisible()
  await settle(page)
  await page.screenshot({ path: `docs/screenshots/${p}-12-chat-room.png` })
  await page.goto('/app/notifications')
  await shot(page, '13-notifications', p)
  await page.goto('/app/profile')
  await shot(page, '14-profile', p)
})

test('Thai interface', async ({ page }, info) => {
  const p = info.project.name
  await signIn(page, 'mali@demo.kbyou.app', 'th')
  await expect(page.getByText('วันนี้อยากทำอะไรดี?')).toBeVisible()
  await shot(page, '15-explore-th', p)
  await page.goto(`/app/activity/${BADMINTON}`)
  await expect(page.getByRole('button', { name: 'ขอเข้าร่วม' }).first()).toBeVisible()
  await shot(page, '16-activity-detail-th', p)
})

test('moderator dashboard', async ({ page }, info) => {
  await signIn(page, 'mod@demo.kbyou.app')
  await page.goto('/app/moderation')
  await expect(page.getByRole('heading', { name: 'Moderation' })).toBeVisible()
  await shot(page, '17-moderation', info.project.name)
})
