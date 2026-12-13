<p align="center">
  <img src="docs/brand/banner.svg" alt="KBYOU, Keep Bonding With You. First Prize, KBU Hackathon 2026. Team Projector X, Kasem Bundit University." width="100%">
</p>

<p align="center">
  <a href="https://kbyou.vercel.app"><b>Live app</b></a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#run-it-locally">Run it locally</a> ·
  <a href="docs/PORTFOLIO_CASE_STUDY.md">Case study</a>
</p>

KBYOU is a campus app for Kasem Bundit University students, teachers and staff. You find an activity, ask to join,
and once the organizer says yes you're in a private group chat with the people who are going. It also suggests
buddies with the reasons you might get along, so nobody has to turn up alone.

Built by **Team Projector X** during the two-day KBU Hackathon 2026, where it won **first prize**.

## The problem

Most students stay inside their own faculty, year and friend group. Activity news is spread across many chats and
pages. For a lot of people, and especially international students, going to something alone is enough of a reason
to stay home. The activities already exist. Going alone is the hard part.

## How it works

![Discover, Connect, Join, Communicate, Participate](docs/diagrams/how-it-works.png)

1. **Discover.** Activities matched to your interests, languages and free time, with the reason for each pick.
2. **Connect.** Buddy suggestions that show what you have in common. A connection only exists when both people say yes.
3. **Join.** You ask to join and the organizer approves, so everyone in a group chose to be there.
4. **Communicate.** A private group chat opens once you're in. Say hi, share a photo, agree where to meet.
5. **Participate.** Your plans live in one place, and you get a notification when something changes.

<p align="center">
  <img src="docs/brand/demo-walkthrough.gif" alt="Six steps in the real app: Explore, ask to join, organizer approves, group chats, buddy suggestions, moderation" width="80%">
  <br><sub>Real screens from the app (demo data). Six steps, three seconds each.</sub>
</p>

<p>
  <img src="docs/screenshots/desktop-05-explore.png" alt="Explore page on desktop" width="64%">
  <img src="docs/screenshots/mobile-12-chat-room.png" alt="Group chat on mobile" width="22%">
</p>

## Features

What the app does today:

| For | Feature |
|---|---|
| Everyone | Sign up and sign in with email and password. Onboarding for interests, languages, free time and group size. Thai and English. Works on phones and desktops. |
| Students | Explore with filters and explained matches. Ask to join, with an optional "match me with someone to go with". My plans. Buddy suggestions and requests. Group chat with photos and files. Notifications. Block and report. |
| Organizers | Create, edit and cancel activities. Approve or decline requests. Remove a participant. Generated covers or your own photo. Verified organizer badge (given by a moderator). |
| Moderators | Report queue, hide messages and activities, verify organizers and teacher or staff accounts, university approval, an audited student ID lookup and an audit log. |

Not built yet: password reset, email verification on the live site (switched off on 12 Dec, see
[the audit](docs/POST_HACKATHON_AUDIT.md)), account deletion, push notifications and KBU single sign-on.

## Safety and privacy

- Student IDs are never shown on profiles, search, chat or buddy matching. A moderator can look one up only with a
  written reason, and every lookup is logged.
- Only approved members can read a group chat or open its files.
- Chat files are private. They open through links that expire after 5 minutes, and moderators can open a file only
  after someone reports that message.
- Anyone can block or report. Reports are reviewed by people, not algorithms.
- Teacher and staff accounts show as unverified until a moderator confirms them.
- MBTI and star signs are only conversation starters. They are never used to rank or match people.

The database enforces these rules itself, so they hold even if someone bypasses the app.

## Architecture

![KBYOU architecture: React app on Vercel, Supabase Auth, PostgreSQL with Row Level Security, protected functions, Realtime and Storage](docs/diagrams/architecture.png)

The browser talks to Supabase directly. Reads are filtered by Row Level Security. Sensitive actions such as joining,
approving, buddy requests and moderation never write to tables directly: they call database functions that check
permissions first. New chat messages and notifications arrive through Supabase Realtime.

## Tech stack

| Part | Tools |
|---|---|
| Frontend | React 19, TypeScript, Vite 8, Tailwind CSS 4, React Router 8, Motion, Lucide icons |
| Backend | Supabase: PostgreSQL with Row Level Security, Auth, Realtime, Storage |
| Hosting | Vercel (app) and Supabase (database), both on free plans |
| Testing | Vitest, Playwright on desktop and mobile, axe-core for accessibility, database security tests, Oxlint |

## Try the demo

Sign in at https://kbyou.vercel.app/auth with a demo account. Demo people and activities are made up and marked
"(Demo)". The team shares the passwords privately.

| Account | What to try |
|---|---|
| `kenji@demo.kbyou.app` | New international student. Ask to join an activity. |
| `ploy@demo.kbyou.app` | Verified organizer. Approve join requests. |
| `mali@demo.kbyou.app` | Organizer with requests already waiting, and a buddy request. |
| `mod@demo.kbyou.app` | Moderator. Reports, verification and the audit log. |

A two minute walkthrough: sign in as Kenji and ask to join one of Ploy's upcoming activities. In a private window,
sign in as Ploy and approve it. Now the two of them can chat in the group.

## Run it locally

You need Node 22 or newer and Docker Desktop.

```bash
npm install
npx supabase start -x studio,edge-runtime,logflare,vector,imgproxy,supavisor
cp .env.example .env.local      # paste the anon key from `npx supabase status`
npx supabase db reset           # schema and demo data
npm run demo:credentials        # sets demo passwords in a git-ignored file
npm run dev                     # http://localhost:5173
```

The local database uses ports 544xx so it doesn't clash with other Supabase projects.
`npm run build` makes the production build. Hosting it yourself: [docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md).

## Tests

```bash
npm test                 # unit tests
npm run test:db          # database tests: privacy rules, permissions, capacity race, chat access
npx playwright test      # browser tests on desktop and mobile
npm run release:check    # all of the above, each on a fresh database, plus the production build
```

Last full run, 11 Dec 2026 (the version that was judged):

| Check | Result |
|---|---|
| Production build | Pass |
| Unit tests | 7 of 7 |
| Database and security tests | 35 of 35 |
| Desktop browser tests | 20 of 20 |
| Mobile browser tests | 8 of 8 |
| Full user journeys (sign in, join and approve, live chat, report and moderate, buddies) | 5 of 5 on desktop, 5 of 5 on mobile |

On 13 Dec the build, unit tests, lint and dependency audit were run again. The database and browser suites were not,
because Docker wouldn't start on that machine. Details: [docs/TEST_REPORT.md](docs/TEST_REPORT.md).

## Project layout

```
src/pages/            Landing, Auth, Onboarding, Explore, Activity, My plans, Buddies, Chats, Profile, Moderation
src/components/       UI parts, activity cards, generated covers, dialogs
src/lib/              Supabase client, auth, Thai and English text, recommendation logic
supabase/migrations/  schema, security rules, protected functions, storage rules, realtime
supabase/seed.sql     demo data
e2e/                  browser tests
scripts/              database tests, demo passwords, release check, brand asset scripts
docs/                 audit, decisions, test report, deployment guide, image sources, achievements
```

## Achievement

**First Prize, KBU Hackathon 2026.** Team Projector X, Kasem Bundit University, 11 to 12 December 2026.

<p align="center">
  <img src="docs/achievements/certificate-preview.jpg" alt="Certificate of Achievement: Winner of the KBU Hackathon 2026, presented to Projector X for the project KBYOU, Keep Bonding With You" width="70%">
  <br><sub>A cleaned digital copy of the printed certificate (cropped and evenly lit, nothing redrawn).
  The original photo is in <a href="docs/achievements/certificate-original.webp">docs/achievements</a>.</sub>
</p>

## Team

Team Projector X has six members. Project lead: **Lwin Min Soe**.
Names, roles and links for the whole team are in [docs/TEAM_CONTRIBUTIONS.md](docs/TEAM_CONTRIBUTIONS.md).

## How we built it

AI coding tools were part of our team. Claude Code wrote most of the code, tests and database rules from our
requirements and design direction. Codex reviewed the work independently, and every issue it found was fixed and
covered by a test. We made the product and design decisions, approved every change to the live system and tested the
app ourselves. `CLAUDE.md` contains the rules we gave the AI, for example never weaken security to make a test pass.

The app itself doesn't use AI. Recommendations are plain rules in `src/lib/recommend.ts`, and every suggestion
explains why it was made.

## Roadmap

| Done | Known limits | Next |
|---|---|---|
| Discover, join with approval, group chat, buddies, notifications, moderation, Thai and English | No password reset. Email confirmation off on the live site. A hidden message stays on screen for people already viewing the chat until they reload. | Custom email sender and confirmation back on, KBU email only. Password reset. Instant removal of hidden messages. A pilot with one student group. |

The full list with priorities is in [docs/POST_HACKATHON_AUDIT.md](docs/POST_HACKATHON_AUDIT.md).

## Contributing

Team members work on their own branch and open a pull request. See [CONTRIBUTING.md](CONTRIBUTING.md).
Found a security problem? Please read [SECURITY.md](SECURITY.md) first.

## License

No license has been chosen yet, so all rights are reserved by the team for now.

## Credits

Club names and venues come from the Office of International Affairs, Kasem Bundit University. KBYOU is a student
project and not an official KBU service. The orange colour is our own design, not official university branding.
Photos are from Unsplash, are illustrative and don't show KBU students. Sources are listed in
[docs/ASSETS.md](docs/ASSETS.md). Fonts: Bricolage Grotesque and Anuphan (SIL Open Font License).
