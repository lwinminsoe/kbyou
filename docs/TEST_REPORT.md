# Test report — Phase 02 (2026-12-11)

Environment: local Supabase (Docker), Vite dev server, **isolated Playwright Chromium** (fresh throwaway profile per run;
no personal browser profile or saved credentials). Viewports: desktop 1440×900, mobile Pixel 7 390×844.

## Results

| Suite | Command | Result |
|---|---|---|
| Unit (recommendation signals) | `npm test` | **5/5 pass** |
| DB integration (real API + RLS) | `npm run test:db` | **23/23 pass** |
| Browser behaviour (desktop) | `npx playwright test e2e/flows.spec.ts` | **8/8 pass** |
| Screens, desktop + mobile | `npx playwright test e2e/screens.spec.ts` | **10/10 pass** (34 screenshots) |
| Accessibility (axe, WCAG 2.1 A/AA) | in flows suite | **0 serious/critical** on 11 screens |
| Production build | `npm run build` | pass (main chunk 639 kB / 196 kB gzip — size warning) |

Run order used: `npx supabase db reset` → `npm run demo:credentials` → `npx playwright test` → `npm run test:db`.

### DB integration coverage
Wrong password rejected · anon denied · create + chat group · past start rejected · self-approval/counters stripped ·
impersonated organizer rejected · duplicate join rejected · direct participation insert rejected · non-organizer
approval rejected · **5 concurrent approvals on capacity 2 → exactly 2** · chat readable/postable only by approved
members · spoofed sender rejected · leaving revokes chat + frees place · student ID owner-only · prefs private ·
`people_cards` hides non-discoverable strangers · sign-up metadata cannot set `is_demo` · self-assigned moderator and
moderator RPC denied · mutual requests → one match · block removes match and prevents requests · notifications private ·
cancellation makes chat read-only.

### Browser coverage
- **Moderator**: non-moderator redirected; resolve report; set university approval (organizer notified); verify organizer;
  student-ID lookup refused without reason, shown with reason; all three actions appear in the audit log.
- **Attachments**: image upload appears via signed URL (`/object/sign/…?token=`); the same object is **not** reachable at
  the public URL; `.txt` rejected with message; attachment persists after reload; non-member sees no group and no files.
- **Keyboard**: skip link → main; visible focus outline; chips toggle with Space; join dialog opens with Enter, focus
  goes to the message field, Tab stays inside, Esc closes and returns focus to the trigger; full request → organizer
  approval → "You're in" without a mouse.
- **Reduced motion**: `prefers-reduced-motion` honoured; transitions ≈ 0; buddy moment renders in place with no travel.
- **Thai**: Explore and Activity detail fully in Thai (desktop + mobile).

## Defects found in Phase 02 and fixed
| Defect | Fix |
|---|---|
| Dialogs put initial focus on Close, so typed text was lost (keyboard users) | Dialog focuses first field after `showModal()` |
| `<dl>` facts nested `dt/dd` too deep (axe serious) | Flattened markup |
| Primary action buried below description on phones | Sticky mobile action bar on Activity detail |
| Thai headings clipped by tight display leading | `:lang(th)` heading line-height 1.25 |
| Selected check invisible on dark interest tile | Paper badge with ink border |
| Demo notifications empty | Seeded notifications matching seeded actions |
| `people_cards` could reveal overlaps for any user id | Migration 3 restricts to discoverable/connected/opted-in |
| Sign-up metadata could flag an account as demo | Migration 3: `is_demo` never from client |
| Shared demo password | Unique per-account passwords; plaintext only in git-ignored file |

## Not verified
- Real phone hardware and Safari/iOS (only Chromium emulation).
- Screen-reader walkthrough (NVDA/VoiceOver).
- Hosted Supabase + Vercel (awaiting Director setup).
- Chat realtime between two simultaneous browsers was observed in Phase 01; not automated.

Screenshots: `docs/screenshots/{desktop|mobile}-NN-*.png` (+ `desktop-18-buddy-moment-reduced-motion.png`).
