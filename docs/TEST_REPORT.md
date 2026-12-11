# Test report — 2026-12-11

Environment: local Supabase (Docker, Postgres 17), Vite dev server, Chrome desktop. Commit: see `git log`.

## Automated

| Suite | Command | Result |
|---|---|---|
| Unit (recommendation signals/scoring) | `npm test` | **5/5 pass** |
| DB integration (real API + RLS, throwaway users) | `npm run test:db` | **21/21 pass** |
| Type-check + production build | `npm run build` | **pass** (main chunk 632 kB / 194 kB gzip — size warning) |

Integration coverage: wrong-password rejection; anon denied; create + chat-group creation; past start rejected;
self-granted university approval / counters stripped; impersonated organizer rejected; duplicate join rejected;
direct `participations` insert rejected; non-organizer approval rejected; **5 concurrent approvals on capacity 2 →
exactly 2**; approved member reads/posts chat, pending requester and outsider cannot; spoofed sender rejected;
leaving revokes chat access and frees a place; student ID owner-only; prefs private; self-assigned moderator
rejected and moderator RPC denied; mutual buddy requests → exactly one match; blocking removes match and blocks
new requests; notifications delivered and private; cancellation makes chat read-only. Test cleans up its activities.

## Manual (browser)

| Flow | Result |
|---|---|
| Demo sign-in (Mali) → Explore with real data and explainable signals | Pass |
| New account sign-up → 4-step onboarding → personalized Explore | Pass |
| Organizer approves request → request leaves queue, member appears, places decrement, toast after DB confirm | Pass |
| Group chat: history, send, realtime "Live" status, Thai text rendering | Pass |
| Buddy request accept → BondMoment overlap animation with shared interests | Pass |
| Mobile 390px Explore (iframe harness) — bottom nav, filters, cards | Pass after fixes |

Bugs found and fixed during QA: filter bar squeezed search (layout), orphan "Picked for you" card, test data leaking
into Explore (test now cleans up), UTC-anchored seed times (now Asia/Bangkok), moderator shown as buddy suggestion,
"1 activity/activities" plural, mobile sticky filter too tall.

## Not yet verified
- Keyboard-only walk-through of every page; screen-reader pass.
- Reduced-motion visual check (implemented via `MotionConfig reducedMotion="user"` + CSS media query).
- Chat attachments upload in the browser (RPC + storage policies implemented; not exercised in UI yet).
- Moderator dashboard in the browser.
- Hosted Supabase / Vercel (not authorized yet).
