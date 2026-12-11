import { test, expect } from '@playwright/test'
import { signIn } from './helpers'

test.beforeEach(async ({}, info) => test.skip(info.project.name !== 'mobile', 'mobile only'))

test('mobile chat: Group info button is named, moves focus into the panel, closes with Esc', async ({ page }) => {
  await signIn(page, 'mali@demo.kbyou.app')
  await page.goto('/app/chats')
  await page.getByRole('link', { name: /coffee exchange/i }).click()
  const info = page.getByRole('button', { name: 'Group info' })
  await expect(info).toBeVisible()
  await info.click()
  const panel = page.getByRole('complementary', { name: 'Group info' })
  await expect(panel).toBeVisible()
  await expect(panel.getByRole('button', { name: 'Close' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(panel).toBeHidden()
  await expect(info).toBeFocused()
})

test('mobile: primary journey controls are reachable above the floating tab bar', async ({ page }) => {
  await signIn(page, 'kenji@demo.kbyou.app')
  await page.goto('/app/activity/22222222-2222-4222-8222-000000000001')
  const join = page.getByRole('button', { name: 'Request to join' }).last() // the sticky mobile bar
  await expect(join).toBeInViewport()
  await join.click()
  await expect(page.getByRole('dialog', { name: /Ask to join/ })).toBeVisible()
})
