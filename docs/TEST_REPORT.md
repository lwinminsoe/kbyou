# Test report

## 13 Dec 2026, branch `post-hackathon` (no application code changed)

| Gate | Result |
|---|---|
| `npm run build` (type-check + production build) | **pass** (main chunk 650 kB / 200 kB gzip) |
| `npm test` | **7/7** |
| `npm run lint` | **0 errors**, 18 warnings (POST_HACKATHON_AUDIT.md P3-1) |
| `npm audit` | **0 vulnerabilities** |
| `npm run test:db`, Playwright suites | **not run**: Docker Desktop would not start, so no local Supabase. Re-run `npm run release:check` once Docker works. |

## 11 Dec 2026, final-candidate-1

The judged code is this plus the blank-page fix (`final-candidate-2`), which was checked with smoke 5/5 desktop,
5/5 mobile and flows 9/9 (STATUS.md).

Produced by `npm run release:check` on the committed code: every browser phase starts from a fresh
`npx supabase db reset` + `npm run demo:credentials` on the **local, disposable** database (the script refuses to run if
`.env.local` points anywhere else). Browser: isolated Playwright Chromium, throwaway profile per run, no personal data.
Desktop 1440×900; mobile Pixel 7 390×844 (touch, mobile UA); responsive sweep 1440 / 1280 / 768 / 390 / 360 / 320.

### Results

| Gate | Result |
|---|---|
| Type-check + clean production build | **pass** |
| Dev-only auth hook absent from bundle | **pass** (0 files) |
| Unit (recommendation signals, photo selection) | **7/7** |
| DB integration + RLS denial (real API, throwaway users) | **35/35** |
| Browser, desktop suites (screens, moderator, attachments, keyboard, two-account approval + live chat, reduced motion, axe, photos offline/fallback, session recovery, responsive) | **20/20 (7.4 min)** |
| Browser, smoke journeys, desktop (sign-in, registration + approval, group chat + report, moderation hide, buddy matching) | **5/5** |
| Browser, mobile suites (screens, Group Info modal + focus trap, sticky join, axe WCAG 2.2 AA incl. target size) | **8/8** |
| Browser, smoke journeys, mobile | **5/5** |

Accessibility: axe WCAG 2.1 AA on 11 desktop screens and WCAG 2.2 AA (incl. target size) on 13 mobile screens, 0 serious/critical.

### Regression tests added for this candidate

| Finding | Fix | Test |
|---|---|---|
| #13 Moderators could read every private chat file | Only files of reported messages; only chat members can report a message (migration 6) | `release #13` (DB), smoke moderation |
| Codex: report control hover-only on touch, 12 px | Always visible, 28 px, named with sender | smoke group chat (mobile), mobile axe target-size |
| Codex: Group Info focus not trapped on phones | Modal dialog on phones, chat inert, Tab trapped, Esc restores focus (focus restore was broken while inert, fixed) | `mobile.spec` Group Info |
| Codex: date filter clipped at 320 px; moderator nav overflow at 768 px | Compact date control; tablet header uses named icon buttons | `responsive.spec` (320 px, moderator, Thai, sign-up) |
| Joined activity scrolled sideways on phones | Explicit single grid column on all responsive grids | smoke registration overflow assertion, `responsive.spec` |
| Codex: Explore filters below the fold / moved while typing / duplicates | Filters first; editorial block above grid; grid excludes featured items | `responsive.spec`, screens |
| Codex: "Create your account" opened sign-in | `/auth?mode=signup` | responsive sweep of `/auth?mode=signup` |
| Codex: tabs / date control lacked arrow keys | WAI-ARIA roving tabindex on all tablists and radiogroups | keyboard suite |
| Codex: Thai moderation labels | Reasons, target types, audit actions translated | responsive sweep (Thai moderator) |
| Photos: "Mario Kart" got the painting photo | Whole-word keyword match | `photos.test.ts` |
| Photos must not depend on Unsplash | Self-hosted WebP; branded fallback | `flows.spec` photos (Unsplash blocked, all photos failing) |
| Buddies banner / sign-in photo panel pushed content off screen | Positioned photo backgrounds respected | screens |
| DB tests left "Plain event" on Explore | Cleanup cancels every test user's activities | `test:db` |

Earlier findings (P0-1…P0-7, release #10-#12) keep their regression tests in `test:db`, `session.spec`, `mobile.spec`.

### Not verified
- Real phones, Safari/iOS, screen readers (NVDA/VoiceOver).
- Hosted Supabase + Vercel: verified separately after deployment (`scripts/hosted-verify.mjs`, see STATUS.md).
- Performance on low-end devices (bundle measured only: main chunk ≈ 650 kB / 200 kB gzip).
