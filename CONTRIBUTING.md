# Contributing to KBYOU

KBYOU is maintained by Team Projector X. Team members are invited as collaborators; anyone else is welcome to open
an issue first.

## Workflow

1. Make a branch from `main`: `git switch -c <your-name>/<short-topic>`.
2. Keep each pull request to one change. Small is easier to review.
3. Before you push:
   ```bash
   npm run lint
   npm test
   npm run build
   ```
   If you changed the database or a screen, also run `npm run test:db` and `npx playwright test` against your local
   Supabase (see the README). Say in the pull request which checks you ran. Don't tick a box for a check you didn't run.
4. Open a pull request and fill in the template. The project lead reviews and merges.

Browser tests save screenshots to `test-results/screenshots`. To refresh the copies in `docs/screenshots`, run them
with `UPDATE_DOCS_SCREENSHOTS=1` and commit only the screenshots you meant to change.

## Releases

Releases are tagged on `main` as `vMAJOR.MINOR.PATCH`, with a GitHub release and a CHANGELOG entry. Before tagging,
set `version` in `package.json` to match (`npm version <x.y.z> --no-git-tag-version`) and move the "Unreleased" notes
under the new version. The judged hackathon build is `v1.0.0-hackathon` and never moves.

## Good first contributions

- **Docs:** fix unclear steps in the README or the deployment guide.
- **Bug fixes:** start with the known limitations in [SECURITY.md](SECURITY.md) and the open issues.
- **Tests:** a Vitest case in `src/lib/*.test.ts`, or a Playwright check in `e2e/`.
- **Design:** keep to the Orange Hour rules below.
- **Accessibility:** keyboard use, screen reader labels, contrast. The axe scans in `e2e/` show what's covered.
- **Thai text:** improve translations in `src/lib/i18n.tsx`.

## Rules that protect users

These apply to every change:

- Sensitive writes go through SECURITY DEFINER database functions. Don't add insert or update RLS policies on
  `participations`, `activity_join_requests`, `buddy_*`, `notifications`, `user_roles` or `chat_members`.
- Every new SQL function is not callable by API roles unless you add it to the grant list on purpose.
- Student IDs stay in `private_identity`.
- Never show success in the UI before the database confirms it.
- Never commit secrets. `.env.local` and `*.local.md` are git-ignored for a reason. Only the public anon key goes in `VITE_*`.
- Demo people and activities stay synthetic and labelled "(Demo)".
- MBTI and star signs are icebreakers only and never used for ranking.

## Orange Hour design rules

- Ivory and ink base. KBYOU orange `#F45C19` is a fill with dark text (white on orange fails contrast); orange text
  uses `brand-deep`. Tokens live in `src/index.css`.
- Bricolage Grotesque for poster headlines, Anuphan for the interface (Thai and Latin).
- Activity covers are generated per category in `src/components/Cover.tsx`.
- No gradient text, glassmorphism, emoji used as icons or invented numbers. Motion respects reduced-motion settings.

## Commits

Write what changed and why in plain words. Use your own GitHub account so the work is credited to you.
Don't rewrite shared history (no force-push to shared branches).
