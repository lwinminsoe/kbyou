# KBYOU — More than classmates.

**Keep Bonding With You.** A campus app for Kasem Bundit University that turns "that sounds fun" into actually going.
Find an activity, find someone to go with, and join a group that is expecting you.

Team Projector X · KBU Hackathon 2026 · Theme: *Life at KBU*

**Live demo:** https://kbyou.vercel.app

<p>
  <img src="docs/screenshots/desktop-05-explore.png" alt="Explore page on desktop" width="64%">
  <img src="docs/screenshots/mobile-12-chat-room.png" alt="Group chat on mobile" width="22%">
</p>

## The problem

Students tend to stay inside their own faculty, year and friend group. Activity news is scattered across different
chats and pages, and going alone — especially as an international student, unsure of the language — is often enough
to stay home. The activities exist. Going alone is the hard part.

## What KBYOU does

1. **Discover** — activities picked for your interests, languages and free time, with the reason each one was picked.
2. **Connect** — buddy suggestions that explain what you share. Both people say yes before a connection exists.
3. **Join** — ask to join; the organizer approves, so every group is people who chose to be there.
4. **Communicate** — a private group chat opens once you're in. Say hi, share a photo, agree where to meet.
5. **Participate** — your plans in one place, with notifications when something changes.

Works on phone and desktop, in Thai and English.

## Safety and privacy

- **Student IDs stay private.** They never appear on profiles, search, chat or matching. A moderator can look one up
  only with a written reason, and every lookup is logged.
- **Organizers approve every participant.** Only approved members can read a group's chat or its files.
- **Chat files are never public.** They open through links that expire after 5 minutes. Moderators can open a file
  only when someone has reported that message.
- **Block and report anywhere.** People, not algorithms, review every report.
- **Teachers and staff are marked unverified** until a moderator confirms them.
- **MBTI and star signs are icebreakers only** — never used to rank or match people.

These rules are enforced by the database itself (Row Level Security and protected database functions), not just
hidden in the interface.

## Try the demo

Sign in at https://kbyou.vercel.app/auth with one of the demo accounts. All demo people and activities are synthetic
and labelled "(Demo)". Passwords are shared privately by the team.

| Account | Shows |
|---|---|
| `kenji@demo.kbyou.app` | New international student — request to join an activity |
| `ploy@demo.kbyou.app` | Verified organizer — approve join requests |
| `mali@demo.kbyou.app` | Student with a waiting buddy request and her own event |
| `sofia@demo.kbyou.app` | Student — buddy match with Mali |
| `mod@demo.kbyou.app` | Moderator — reports, verification, audit log |

Quick walkthrough: sign in as Kenji and request to join *Sunset badminton doubles*; in a private window sign in as Ploy
and approve; both can now chat in the group.

## Tech stack

| Part | Tools |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Motion, Lucide icons |
| Backend | Supabase: PostgreSQL with Row Level Security, Auth, Realtime (live chat), Storage |
| Hosting | Vercel (website) + Supabase (database) |
| Testing | Vitest, Playwright (desktop and mobile), axe-core (accessibility), database security tests, Oxlint |

## Run it locally

Requirements: Node 22+ and Docker Desktop.

```bash
npm install
npx supabase start -x studio,edge-runtime,logflare,vector,imgproxy,supavisor
cp .env.example .env.local      # paste the anon key printed by `npx supabase status`
npx supabase db reset           # schema + demo data
npm run demo:credentials        # gives each demo account its own password (written to a git-ignored file)
npm run dev                     # http://localhost:5173
```

The local database runs on ports 544xx so it doesn't clash with other Supabase projects.

## Tests

```bash
npm test                 # unit tests
npm run test:db          # database tests: privacy rules, permissions, capacity race, chat access
npx playwright test      # browser tests on desktop and mobile
npm run release:check    # everything above, each on a fresh database, plus the production build
```

Latest release check: build ✓ · unit 7/7 · database 35/35 · desktop browser 20/20 · mobile browser 8/8 ·
end-to-end journeys (sign-in, join and approve, live chat, report and moderate, buddy matching) 5/5 on desktop and
5/5 on mobile. Details in [docs/TEST_REPORT.md](docs/TEST_REPORT.md).

## Project layout

```
src/pages/            screens: Landing, Auth, Onboarding, Explore, Activity, My plans, Buddies, Chats, Profile, Moderation
src/components/       UI kit, activity cards, generated covers, dialogs
src/lib/              Supabase client, auth, Thai/English text, recommendation logic
supabase/migrations/  database schema, security rules, protected functions, storage rules, realtime
supabase/seed.sql     labelled demo data
e2e/                  browser tests
scripts/              database tests, demo credentials, release check
docs/                 decisions, test report, asset sources, hosting guide
```

## How we built it

We used AI coding tools as part of the team. Claude Code wrote most of the code, tests and database rules, working
from our requirements, design direction and review; Codex acted as an independent reviewer, and its findings were
fixed and covered by tests. The team made the product and design decisions, approved every change to the live
system, and tested the app ourselves. `CLAUDE.md` holds the rules we gave the AI — for example, never weaken
security to make a test pass, and never show success before the database confirms.

The app itself uses no AI: recommendations are simple rules you can read in `src/lib/`, and every suggestion shows
why it was made.

## Credits

Club names and venues are from the Office of International Affairs, Kasem Bundit University. KBYOU is a student
project, not an official KBU service; its colours are our own design, not official university branding. Photos are
from Unsplash (illustrative, not KBU students) and are served from this repo — sources in
[docs/ASSETS.md](docs/ASSETS.md).
