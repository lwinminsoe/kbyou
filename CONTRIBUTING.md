# Contributing to KBYOU

KBYOU is maintained by Team Projector X. Team members are invited as collaborators; anyone else is welcome to open
an issue first.

## Workflow

1. Make a branch from `post-hackathon` (or `main` once it's updated): `git switch -c <your-name>/<short-topic>`.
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

## Good first contributions

- **Docs:** fix unclear steps in the README or the deployment guide.
- **Bug fixes:** start with the open items in `docs/POST_HACKATHON_AUDIT.md`.
- **Tests:** a Vitest case in `src/lib/*.test.ts`, or a Playwright check in `e2e/`.
- **Design:** keep to the Orange Hour rules in `CLAUDE.md` (orange is a fill with dark text, no gradient text, no emoji icons).
- **Accessibility:** keyboard use, screen reader labels, contrast. The axe scans in `e2e/` show what's covered.
- **Thai text:** improve translations in `src/lib/i18n.tsx`.

## Rules that protect users

These come from `CLAUDE.md` and apply to every change:

- Sensitive writes go through SECURITY DEFINER database functions. Don't add insert or update RLS policies on
  `participations`, `activity_join_requests`, `buddy_*`, `notifications`, `user_roles` or `chat_members`.
- Every new SQL function is not callable by API roles unless you add it to the grant list on purpose.
- Student IDs stay in `private_identity`.
- Never show success in the UI before the database confirms it.
- Never commit secrets. `.env.local` and `*.local.md` are git-ignored for a reason. Only the public anon key goes in `VITE_*`.
- Demo people and activities stay synthetic and labelled "(Demo)".

## Commits

Write what changed and why in plain words. Use your own GitHub account so the work is credited to you.
Don't rewrite shared history (no force-push to shared branches).
