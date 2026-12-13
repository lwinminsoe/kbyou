import { test, expect, type Page } from '@playwright/test'
import { signIn, settle } from './helpers'

// Representative widths from the brief. No page may scroll sideways, and no control may be cut off, at any of them.
const WIDTHS = [1440, 1280, 768, 390, 360, 320]
const SCREENS = ['/app', '/app/activity/22222222-2222-4222-8222-000000000001', '/app/activity/22222222-2222-4222-8222-000000000003', '/app/buddies', '/app/chats', '/app/plans', '/app/create', '/app/profile', '/app/notifications']

test.beforeEach(() => test.skip(test.info().project.name !== 'desktop', 'runs its own viewports'))

/** Page-level sideways scroll, plus any visible control that ends outside the viewport without being in a scroller. */
async function layoutProblems(page: Page, label: string) {
  return page.evaluate((label) => {
    const out: string[] = []
    const vw = document.documentElement.clientWidth
    const over = document.documentElement.scrollWidth - vw
    if (over > 1) out.push(`${label} overflows by ${over}px`)
    const scrolls = (el: Element | null): boolean => {
      for (let e = el?.parentElement; e; e = e.parentElement) {
        const ox = getComputedStyle(e).overflowX
        if (ox === 'auto' || ox === 'scroll') return true
      }
      return false
    }
    for (const el of document.querySelectorAll<HTMLElement>('button, a[href], input, select, [role=radio], [role=tab]')) {
      const r = el.getBoundingClientRect()
      if (!r.width || !r.height || getComputedStyle(el).visibility === 'hidden') continue
      if ((r.right > vw + 1 || r.left < -1) && !scrolls(el)) out.push(`${label}: control cut off "${(el.textContent || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 30)}" (${Math.round(r.left)}–${Math.round(r.right)} of ${vw})`)
      if (el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflowX === 'hidden' && el.matches('[role=radio], [role=tab]'))
        out.push(`${label}: text clipped in "${el.textContent?.trim().slice(0, 30)}"`)
    }
    return out
  }, label)
}

test('no horizontal overflow or clipped controls at 1440/1280/768/390/360/320 (member, signed-out, moderator, Thai)', async ({ page, browser }) => {
  test.setTimeout(600_000)
  await signIn(page, 'mali@demo.kbyou.app')
  const problems: string[] = []
  for (const w of WIDTHS) {
    await page.setViewportSize({ width: w, height: 900 })
    for (const s of SCREENS) {
      await page.goto(s)
      await settle(page)
      problems.push(...await layoutProblems(page, `${s} @${w}px`))
      if (w === 768 || w === 360 || w === 320) await page.screenshot({ path: `test-results/responsive/w${w}${s.replace(/\W+/g, '-').slice(0, 30)}.png` })
    }
  }
  // Signed out: landing, sign-in, sign-up — English and Thai.
  for (const lang of ['en', 'th']) for (const w of WIDTHS) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 } })
    const p2 = await ctx.newPage()
    await p2.goto('/'); await p2.evaluate((l) => localStorage.setItem('kbyou.lang', l), lang)
    for (const s of ['/', '/auth', '/auth?mode=signup']) {
      await p2.goto(s); await settle(p2)
      problems.push(...await layoutProblems(p2, `${s} [${lang}] @${w}px`))
    }
    await ctx.close()
  }
  // Moderator: header navigation (extra item) and the dashboard tabs — English and Thai.
  for (const lang of ['en', 'th'] as const) {
    const ctx = await browser.newContext()
    const mp = await ctx.newPage()
    await signIn(mp, 'mod@demo.kbyou.app', lang)
    for (const w of WIDTHS) {
      await mp.setViewportSize({ width: w, height: 900 })
      for (const s of ['/app', '/app/moderation']) {
        await mp.goto(s); await settle(mp)
        problems.push(...await layoutProblems(mp, `mod ${s} [${lang}] @${w}px`))
      }
      if (lang === 'en' && (w === 768 || w === 320)) await mp.screenshot({ path: `test-results/responsive/w${w}-moderation.png` })
    }
    await ctx.close()
  }
  expect(problems, problems.join('\n')).toEqual([])
})
