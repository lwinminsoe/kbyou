# Test report

## 13 Dec 2026, v1.1.0

`npm run release:check` on the local, disposable database, fresh reset before each phase.

| Gate | Result |
|---|---|
| Type-check + production build | **pass** (main chunk 650 kB / 200 kB gzip) |
| Dev-only auth hook absent from bundle | **pass** |
| Unit | **7/7** |
| DB integration + RLS | **36/36** (new: live moderation) |
| Browser, desktop suites | **28/28** (new: 6 password reset and auth-link tests, 2 live moderation tests) |
| Smoke journeys, desktop / mobile | **5/5**, **5/5** |
| Browser, mobile suites | **8/8** |
| Lint | **0 errors**, 11 warnings: 7 fast-refresh hints on provider modules, 2 form fills from loaded data, 1 `Date.now` in a memo, 1 intentional dependency pass-through in `useAsync` |
| `npm audit` | **0 vulnerabilities** |

Baseline before the changes (same machine, same day, winning code): build pass, 7/7, 35/35, desktop 20/20, smoke 5/5 + 5/5,
mobile 8/8. The live-moderation browser test was run once against the old `ChatRoom.tsx` and failed as expected
(hidden message still on screen), then passed with the fix.

New tests:

| Finding | Test |
|---|---|
| P2-3 hidden message stays in open chats | `test:db` live moderation; `moderation-live.spec.ts` (live removal with exactly one reload request, reload, API, real disconnect and reconnect) |
| P2-2 no password reset | `auth.spec.ts`: no account enumeration, full reset from the emailed link in the local inbox (validation, reload, old password refused), used link, no link, expired confirmation link, resend confirmation (server reply simulated) |

## 11 Dec 2026, final-candidate-1

The judged code is this plus the blank-page fix (`final-candidate-2`), which was checked with smoke 5/5 desktop,
5/5 mobile and flows 9/9.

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
- Hosted Supabase + Vercel: verified separately after deployment (`scripts/hosted-verify.mjs`).
- Performance on low-end devices (bundle measured only: main chunk ≈ 650 kB / 200 kB gzip).
