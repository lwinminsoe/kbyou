# Status

## 13 Dec 2026: after the hackathon
- **First prize, KBU Hackathon 2026.** Judged version tagged `kbu-hackathon-2026-winner` (`904c204`, the submitted `creative-final`).
- Work continues on branch `post-hackathon`. Audit, findings and the progress log: [POST_HACKATHON_AUDIT.md](POST_HACKATHON_AUDIT.md).
- Production auth changed on 12 Dec: sign-up **open**, email confirmation **off** (free mailer rate limit). Open item P2-1.
- No application code has changed since `final-candidate-2`.

## 11 Dec 2026: final-candidate-1

## Done
- Orange Hour identity across all screens, desktop + mobile, Thai and English; real photography (docs/ASSETS.md).
- All independent-review P0/P1 findings and release #10-#12 fixed, each with a regression test (TEST_REPORT.md).
- Release blockers closed for final-candidate-1:
  - **#13 attachment moderation / privacy**: moderators could read every private chat file. Now only files of
    *reported* messages (evidence); a message can only be reported by a member of that chat (migration 6).
    Moderators see reported images/files inline in the queue; a revoked or hidden file shows "File no longer available"
    instead of loading forever.
  - **#14 mobile accessibility**: chat "Report message" was hover-only (invisible on touch) and 12 px; now always
    visible, 28 px, named with the sender. Group info on phones is a modal dialog (chat behind it inert).
    New mobile axe scan (WCAG 2.2 AA incl. target size) on 13 screens.
  - **#15 mobile layout**: activity page in the joined state scrolled sideways (implicit grid column); all
    responsive grids now have an explicit single column on phones.
  - **#16 photo backgrounds**: Buddies banner and desktop sign-in panel rendered the photo at natural height
    (positioning class overridden), pushing content below the fold.
  - DB test cleanup no longer leaves test activities ("Plain event") on Explore.
- `npm run release:check`: every gate, each browser phase on a freshly reset local database.

## Deployment (done 2026-12-11, team lead chose "Deploy now")
- Supabase `sxwkwyhdwbcvcopxjkud` (the only project the team lead's CLI account owns; was empty): 6 migrations + seed,
  hosted demo passwords, `supabase/hosted-api-grants.sql` (new hosted projects grant API roles no table access by
  default; RLS still governs rows, anon still gets nothing), sign-ups disabled at first (opened with confirmation, then
  confirmation off on 12 Dec, see above), site URL `https://kbyou.vercel.app`.
- Vercel `kbyou`: env vars point at that project; tagged commit `77caafe5` deployed to production
  (`https://kbyou.vercel.app`). Generated deployment URLs are protected; the production domain is public (data needs sign-in).
- `node scripts/hosted-verify.mjs sxwkwyhdwbcvcopxjkud`: 6/6 PASS.
- final-candidate-2: fixes blank My plans / Explore after nav clicks in production builds (route exit animation stalled
  at opacity 0 with the new page inside the leaving wrapper). Page transition is now enter-only. Reproduced and verified
  with a nav-click probe on a production build (4/8 blank -> 0/8); smoke desktop 5/5, mobile 5/5, flows 9/9.

## Known limitations
See POST_HACKATHON_AUDIT.md section 4, history/BACKEND_REVIEW.md "Known limitations" and TEST_REPORT.md "Not verified".
