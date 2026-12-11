# Status — final-candidate-1 (2026-12-11)

## Done
- Orange Hour identity across all screens, desktop + mobile, Thai and English; real photography (docs/ASSETS.md).
- All independent-review P0/P1 findings and release #10–#12 fixed, each with a regression test (TEST_REPORT.md).
- Release blockers closed for final-candidate-1:
  - **#13 attachment moderation / privacy** — moderators could read every private chat file. Now only files of
    *reported* messages (evidence); a message can only be reported by a member of that chat (migration 6).
    Moderators see reported images/files inline in the queue; a revoked or hidden file shows "File no longer available"
    instead of loading forever.
  - **#14 mobile accessibility** — chat "Report message" was hover-only (invisible on touch) and 12 px; now always
    visible, 28 px, named with the sender. Group info on phones is a modal dialog (chat behind it inert).
    New mobile axe scan (WCAG 2.2 AA incl. target size) on 13 screens.
  - **#15 mobile layout** — activity page in the joined state scrolled sideways (implicit grid column); all
    responsive grids now have an explicit single column on phones.
  - **#16 photo backgrounds** — Buddies banner and desktop sign-in panel rendered the photo at natural height
    (positioning class overridden), pushing content below the fold.
  - DB test cleanup no longer leaves test activities ("Plain event") on Explore.
- `npm run release:check`: every gate, each browser phase on a freshly reset local database.

## Deployment (after Codex QA PASS for the tagged SHA)
1. Director confirms the **new** Supabase project ref (`.env.hosted.local` still names the older `ernenryalohgrehknqdn`).
2. Director: `npx supabase login`; link + `db push` (password prompt is the Director's) → 6 migrations.
3. Seed + hosted demo passwords (HOSTED_SETUP.md §3), auth URLs (§4).
4. Vercel project `kbyou` (linked): set `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` (publishable key) for
   Production/Preview, deploy the tagged commit, Deployment Protection → All Deployments.
5. `node scripts/hosted-verify.mjs <ref>` + browser sign-in on the protected URL.

## Known limitations
See BACKEND_REVIEW.md "Known limitations" and TEST_REPORT.md "Not verified".
