import { test, expect } from '@playwright/test'
import { signIn } from './helpers'

test.beforeEach(async ({}, info) => test.skip(info.project.name !== 'mobile', 'mobile only'))

test('mobile chat: Group info is a named modal dialog — focus moves in, stays trapped, Esc closes and restores focus', async ({ page }) => {
  await signIn(page, 'mali@demo.kbyou.app')
  await page.goto('/app/chats')
  await page.getByRole('link', { name: /coffee exchange/i }).click()
  const info = page.getByRole('button', { name: 'Group info' })
  await expect(info).toBeVisible()
  await info.click()
  // On phones the panel covers the screen, so it is a modal dialog that keeps keyboard focus inside.
  const panel = page.getByRole('dialog', { name: 'Group info' })
  await expect(panel).toBeVisible()
  await expect(panel.getByRole('button', { name: 'Close' })).toBeFocused()
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab')
    expect(await page.evaluate(() => !!document.activeElement?.closest('#group-info'))).toBeTruthy()
  }
  await page.keyboard.press('Shift+Tab')
  expect(await page.evaluate(() => !!document.activeElement?.closest('#group-info'))).toBeTruthy()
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

test('mobile accessibility: no serious/critical axe violations (WCAG 2.2 AA incl. target size) on primary screens', async ({ page, browser }) => {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  const { settle } = await import('./helpers')
  const tags = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']
  const report: string[] = []
  const scan = async (p: typeof page, s: string) => {
    const r = await new AxeBuilder({ page: p }).withTags(tags).analyze()
    for (const v of r.violations.filter((x) => x.impact === 'serious' || x.impact === 'critical'))
      report.push(`${s}: ${v.id} (${v.impact}) — ${v.nodes.length} node(s): ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`)
  }
  await signIn(page, 'mali@demo.kbyou.app')
  for (const s of ['/app', '/app/activity/22222222-2222-4222-8222-000000000001', '/app/activity/22222222-2222-4222-8222-000000000003', '/app/create', '/app/plans', '/app/buddies', '/app/chats', '/app/notifications', '/app/profile']) {
    await page.goto(s); await settle(page); await scan(page, s)
  }
  await page.goto('/app/chats')
  await page.getByRole('link', { name: /coffee exchange/i }).click()
  await settle(page); await scan(page, 'chat room')
  await page.getByRole('button', { name: 'Group info' }).click()
  await settle(page); await scan(page, 'chat room + group info')
  const ctx = await browser.newContext({ ...test.info().project.use })
  const anon = await ctx.newPage()
  for (const s of ['/', '/auth']) { await anon.goto(s); await settle(anon); await scan(anon, s) }
  await ctx.close()
  const mod = await browser.newContext({ ...test.info().project.use })
  const mp = await mod.newPage()
  await signIn(mp, 'mod@demo.kbyou.app')
  await mp.goto('/app/moderation'); await settle(mp); await scan(mp, '/app/moderation')
  await mod.close()
  console.log(report.join('\n') || 'axe (mobile): no serious/critical violations')
  expect(report, report.join('\n')).toEqual([])
})
