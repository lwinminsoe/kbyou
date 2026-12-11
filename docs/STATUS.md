# Status — creative-final (2026-12-11)

## Done
- Orange "Orange Hour" visual identity across all screens (desktop + mobile), Thai and English.
- `/app/profile` loading defect fixed with regression tests.
- All independent-review P0 and P1 findings fixed, each with a regression test (see TEST_REPORT.md).
- Release #10–#12 fixed (hidden attachments, signed URL lifetime, mobile Group info).
- Tag `release-candidate-1` on https://github.com/lwinminsoe/kbyou (private) — frozen for Codex QA.
- Hosted project `ernenryalohgrehknqdn` verified reachable and empty; migrations not yet applied (needs Supabase CLI login by the Director).

## Final creative pass
- Branch `creative-final` (from `release-candidate-1`, which stays untouched for Codex QA).
- Real photography, photo-led auth (demo panel removed), editorial Explore (feature / happening soon / grid), immersive activity hero, Buddies photo banner + you-and-them tiles, landing photo composition.
- Before/after: `docs/before-after/`.

## Waiting on the Director (hosted deployment)
1. `! npx vercel login`.
2. Hosted Supabase project; you run `npx supabase login / link / db push` (password prompt is yours); send only Project URL + anon key.
3. SQL editor: run `supabase/seed.sql`, then `supabase/demo-passwords.local.sql`.
4. Auth URL settings; optionally disable public sign-ups for the team test.
5. Vercel: Deployment Protection → All Deployments; one Shareable Link for teammates.

## Known limitations
See BACKEND_REVIEW.md "Known limitations" and TEST_REPORT.md "Not verified".
