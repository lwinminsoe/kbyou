import { readFileSync } from 'node:fs'
import { expect, type Page } from '@playwright/test'

/** Demo credentials come from the git-ignored file written by `npm run demo:credentials`. */
export function demoPassword(email: string) {
  const md = readFileSync(new URL('../demo-credentials.local.md', import.meta.url), 'utf8')
  const cells = md.split('\n').map((l) => l.split('|').map((c) => c.trim())).find((c) => c[2] === email)
  if (!cells) throw new Error(`No demo credential for ${email}. Run npm run demo:credentials.`)
  return cells[3].replaceAll('`', '')
}

export async function signIn(page: Page, email: string, lang: 'en' | 'th' = 'en') {
  await page.goto('/auth')
  await page.evaluate((l) => localStorage.setItem('kbyou.lang', l), lang)
  await page.reload()
  await page.locator('#email').fill(email)
  await page.locator('#password').fill(demoPassword(email))
  await page.locator('form button[type=submit]').click()
  await expect(page).toHaveURL(/\/app/)
  await page.waitForLoadState('networkidle')
}

export async function settle(page: Page) {
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(900) // let entrance motion finish before capturing
}

// Test screenshots go to test-results/ so a normal run never changes tracked files.
// To refresh the committed copies in docs/screenshots, run with UPDATE_DOCS_SCREENSHOTS=1.
export const SHOT_DIR = process.env.UPDATE_DOCS_SCREENSHOTS === '1' ? 'docs/screenshots' : 'test-results/screenshots'
