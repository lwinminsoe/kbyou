# Changelog

## Unreleased

- `npm run release:check` now records a failed database reset, always prints the full summary, and saves it with
  the tested commit to `test-results/release-check.txt`.
- Browser tests save screenshots to `test-results/screenshots`; `docs/screenshots` changes only when run with
  `UPDATE_DOCS_SCREENSHOTS=1`.
- `package.json` version follows the releases (now 1.1.0).
- Deployment guide states what production runs, as verified on 13 December 2026, and links a plan for turning
  email confirmation back on.

## v1.1.0 (13 December 2026)

Improvements after the hackathon. Released in `main`; the live site gets them with the next deploy.

**New**
- Password reset. "Forgot password?" emails a link that opens a page to choose a new password. The reply is the same
  whether or not an account exists, so the form can't be used to discover accounts.
- Clear messages for expired or already used email links, and a way to resend the confirmation email.

**Fixed**
- A message hidden by a moderator now disappears at once for people who already have the chat open, and stays hidden
  after reconnecting (database migration `20261213000001_live_moderation`).
- Leaving a chat no longer leaves a background refresh running.
- Overlapping chat refreshes can no longer bring back an old view or drop a new message.
- Keyboard focus is kept when switching between sign in and password reset.

**Project**
- README rewritten around the team's process, with the winner certificate, architecture and real screenshots.
- Continuous integration on GitHub Actions (lint, unit tests, build).
- Contributing guide, security policy, issue and pull request templates.
- Lint warnings reduced from 18 to 11. Each remaining one is a deliberate pattern.

**Tests:** unit 7/7, database 36/36, browser 28/28 desktop and 8/8 mobile, smoke journeys 5/5 on each.

## v1.0.0-hackathon (12 December 2026)

The version judged at KBU Hackathon 2026, where KBYOU won first prize. Commit `904c204`.

- Discover: activities matched to interests, languages, free time and group size, with the reason for each pick.
- Join: requests the organizer approves, with capacity enforced in the database.
- Group chat for approved members, with photos and files served through short-lived private links.
- Buddy suggestions that show what two people have in common; connections need both to agree.
- Notifications, Thai and English, generated activity covers, layouts for phones and desktops.
- Moderation: reports, hiding messages and activities, organizer and staff verification, an audited student ID
  lookup and an audit log.
- Security enforced in Postgres: Row Level Security and permission-checked database functions.
