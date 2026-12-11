# Test report — creative-final (2026-12-11)

All results below were produced on the `creative-final` code (not earlier tags), from a clean `npx supabase db reset` +
`npm run demo:credentials`. Browser: **isolated Playwright Chromium** with a fresh throwaway profile per run (no personal
profile or saved credentials). Viewports: desktop 1440×900, mobile Pixel 7 390×844.

## Results

| Suite | Command | Result |
|---|---|---|
| Type-check + clean production build | `rm -rf dist node_modules/.tmp && npm run build` | **pass** — main chunk 648 kB / 199 kB gzip |
| Unit (recommendation signals) | `npm test` | **5/5** |
| DB integration + RLS (real API, throwaway users) | `npm run test:db` | **34/34** (incl. 10 review regressions + hidden-attachment revocation) |
| Screens, desktop + mobile | `npx playwright test e2e/screens.spec.ts` | **10/10** (34 screenshots) |
| Behaviour (moderator, attachments, keyboard, two-account approval + realtime chat, reduced motion, axe) | `npx playwright test e2e/flows.spec.ts` | **8/8** (axe 0 serious/critical with photo overlays) |
| Auth reliability (missing profile, request failure, repeated SIGNED_IN, stale result) | `npx playwright test e2e/session.spec.ts` | **5/5** |
| Mobile (Group info button name/focus/Esc; sticky join action above tab bar) | `npx playwright test e2e/mobile.spec.ts` | **2/2** |
| Responsive: no horizontal overflow on 10 screens at 1440 / 1280 / 768 / 390 / 360 px | `npx playwright test e2e/responsive.spec.ts` | **1/1** (caught and fixed 2 overflow bugs) |
| Accessibility (axe WCAG 2.1 A/AA) | in flows suite | **0 serious/critical** on 11 screens with the new orange palette |
| Dev-only auth test hook absent from production bundle | `grep __kbyouSupabase dist/assets/*.js` | **0 files** |

The two new auth tests were checked against the previous `auth.tsx`: both **fail** there (form text lost on a same-user
`SIGNED_IN`; "Hey Mali" shown while signed in as Kenji) and **pass** on the fix.

## Independent review findings → regression tests

| Finding | Fix | Test |
|---|---|---|
| P0-1 club impersonation | `can_use_club` in `guard_activity` (insert + change); organizers can't set own club; moderator assigns via `mod_set_organizer_verified(p_club)`; form lists only authorised clubs | `review P0-1` ×2 (create, update, self-assign) |
| P0-2 preference reconstruction | Max 5 interests / 4 languages; 10 preference edits/day; cards cap at 2 interests / 1 language / 1 time slot, `score` null | `review P0-2` ×3 |
| P0-2 activity buddy scope + consent | `activity_buddies` / `people_cards` / `send_buddy_request` require the caller to be in the same visible activity and the other person to have opted in | `review P0-2: "go together" …` |
| P0-3 auth reliability | Errors and missing profiles end in an actionable state; stale sessions signed out with explanation; same-user `SIGNED_IN` no longer resets the UI; superseded responses discarded | `session.spec.ts` ×5 |
| P0-4 teacher/staff impersonation | `profiles.identity_verified` (moderator-only, reset on type change); "(unverified)" label; moderator queue | `review P0-4` |
| P0-5 helper function grants | Default-deny function allowlist; `has_role`, `is_blocked_between`, `_require_*`, trigger functions not callable | `review P0-5` |
| P0-6 hidden/cancelled in buddy discovery | Visibility check in `_shares_buddy_activity`; shared-activity counts ignore hidden/cancelled | `review P0-6` |
| P0-7 date validation on update | Same future / ≤180-day rules on any time change; finished or cancelled activities not editable | `review P0-7` |
| P1 `public/__mobile.html` | Removed | — |
| Release #10 hidden message attachments readable | `can_read_attachment` on row + storage object (migration 5) | `release #10` |
| Release #11 attachment URL lifetime | 5-minute signed URLs; residual ≤5 min validity documented | (documented limitation) |
| Release #12 mobile Group info button unnamed | `aria-label`, focus moves into panel, Esc closes and restores focus | `mobile.spec.ts` |
| P1 docs (public avatars/covers, credentials) | `BACKEND_REVIEW.md`, `CLAUDE.md` corrected | — |

## Other Phase 03 fixes
- `/app/profile` stuck on Loading (session for a deleted account / failed request) — root cause and fix in commit `f1e96cb`.
- Network errors shown as "TypeError: Failed to fetch" → friendly, localised message.

## Not verified
- Real phones, Safari/iOS, screen readers (NVDA/VoiceOver).
- Hosted Supabase + Vercel (awaiting Director setup).
- Performance on low-end devices (bundle measured only).
