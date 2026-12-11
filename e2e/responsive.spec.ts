import { test, expect } from '@playwright/test'
import { signIn, settle } from './helpers'

// Representative widths from the brief. No page may scroll sideways at any of them.
const WIDTHS = [1440, 1280, 768, 390, 360]
const SCREENS = ['/app', '/app/activity/22222222-2222-4222-8222-000000000001', '/app/buddies', '/app/chats', '/app/plans', '/app/create', '/app/profile', '/app/notifications']

test.beforeEach(async ({}, info) => test.skip(info.project.name !== 'desktop', 'runs its own viewports'))

test('no horizontal overflow on primary screens at 1440/1280/768/390/360', async ({ page }) => {
  test.setTimeout(300_000)
  await signIn(page, 'mali@demo.kbyou.app')
  const problems: string[] = []
  for (const w of WIDTHS) {
    await page.setViewportSize({ width: w, height: 900 })
    for (const s of SCREENS) {
      await page.goto(s)
      await settle(page)
      const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      if (over > 1) problems.push(`${s} @${w}px overflows by ${over}px`)
      if (w === 768 || w === 360) await page.screenshot({ path: `docs/screenshots/w${w}${s.replace(/\W+/g, '-')}.png` })
    }
  }
  for (const w of WIDTHS) {
    await page.setViewportSize({ width: w, height: 900 })
    for (const s of ['/', '/auth']) {
      const ctx = await page.context().browser()!.newContext({ viewport: { width: w, height: 900 } })
      const p2 = await ctx.newPage()
      await p2.goto(s); await settle(p2)
      const over = await p2.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      if (over > 1) problems.push(`${s} @${w}px overflows by ${over}px`)
      await ctx.close()
    }
  }
  expect(problems, problems.join('\n')).toEqual([])
})
