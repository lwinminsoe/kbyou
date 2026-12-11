# KBYOU: More than classmates

**Keep Bonding With You.** A campus app for Kasem Bundit University students, teachers and staff.
Find an activity, find someone to go with, and join a group that is expecting you.

Team Projector X · KBU Hackathon 2026 · Theme: Life at KBU

**Live demo:** https://kbyou.vercel.app

<p>
  <img src="docs/screenshots/desktop-05-explore.png" alt="Explore page on desktop" width="64%">
  <img src="docs/screenshots/mobile-12-chat-room.png" alt="Group chat on mobile" width="22%">
</p>

## Why we built it

Most students stay inside their own faculty, year and friend group. Activity news is spread across many chats and
pages. For a lot of people, and especially international students, going to something alone is enough of a reason
to stay home. The activities already exist. Going alone is the hard part.

## How it works

```mermaid
flowchart LR
    A[Discover<br/>activities picked for you] --> B[Connect<br/>with a buddy]
    B --> C[Join<br/>organizer approves]
    C --> D[Communicate<br/>private group chat]
    D --> E[Participate<br/>show up together]
```

1. **Discover.** Activities matched to your interests, languages and free time, with the reason for each pick.
2. **Connect.** Buddy suggestions that show what you have in common. A connection only exists when both people say yes.
3. **Join.** You ask to join and the organizer approves, so everyone in a group chose to be there.
4. **Communicate.** A private group chat opens once you are in. Say hi, share a photo, agree where to meet.
5. **Participate.** Your plans live in one place, and you get a notification when something changes.

The app works on phones and desktops, in Thai and English.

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

```mermaid
flowchart TB
    subgraph Client["Browser: phone or desktop"]
        UI["React app<br/>Thai and English"]
    end
    subgraph Vercel["Vercel"]
        Site["Static site"]
    end
    subgraph Supabase["Supabase"]
        Auth["Auth<br/>email and password"]
        DB[("PostgreSQL<br/>Row Level Security")]
        RPC["Protected functions<br/>join, approve, buddies, moderation"]
        RT["Realtime<br/>live chat"]
        ST["Storage<br/>private chat files"]
    end
    Site --> UI
    UI --> Auth
    UI -->|reads, limited by RLS| DB
    UI -->|sensitive actions| RPC
    RPC --> DB
    DB --> RT
    RT --> UI
    UI -->|signed links, 5 min| ST
```

Sensitive actions such as joining, approving, sending buddy requests and moderation never write to tables directly.
They go through database functions that check permissions first.

## Try the demo

Sign in at https://kbyou.vercel.app/auth with a demo account. Demo people and activities are made up and marked
"(Demo)". The team shares the passwords privately.

| Account | What to try |
|---|---|
| `kenji@demo.kbyou.app` | New international student. Request to join an activity. |
| `ploy@demo.kbyou.app` | Verified organizer. Approve join requests. |
| `mali@demo.kbyou.app` | Student with a pending buddy request and her own event. |
| `sofia@demo.kbyou.app` | Student. Buddy match with Mali. |
| `mod@demo.kbyou.app` | Moderator. Reports, verification and the audit log. |

A two minute walkthrough: sign in as Kenji and ask to join *Sunset badminton doubles*. In a private window, sign in as
Ploy and approve the request. Now the two of them can chat in the group.

## Tech stack

| Part | Tools |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Motion, Lucide icons |
| Backend | Supabase: PostgreSQL with Row Level Security, Auth, Realtime, Storage |
| Hosting | Vercel and Supabase |
| Testing | Vitest, Playwright on desktop and mobile, axe-core for accessibility, database security tests, Oxlint |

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

The local database uses ports 544xx so it does not clash with other Supabase projects.

## Tests

```bash
npm test                 # unit tests
npm run test:db          # database tests: privacy rules, permissions, capacity race, chat access
npx playwright test      # browser tests on desktop and mobile
npm run release:check    # all of the above, each on a fresh database, plus the production build
```

Latest full run:

| Check | Result |
|---|---|
| Production build | Pass |
| Unit tests | 7 of 7 |
| Database and security tests | 35 of 35 |
| Desktop browser tests | 20 of 20 |
| Mobile browser tests | 8 of 8 |
| Full user journeys (sign in, join and approve, live chat, report and moderate, buddies) | 5 of 5 on desktop, 5 of 5 on mobile |

More detail in [docs/TEST_REPORT.md](docs/TEST_REPORT.md).

## Project layout

```
src/pages/            Landing, Auth, Onboarding, Explore, Activity, My plans, Buddies, Chats, Profile, Moderation
src/components/       UI parts, activity cards, generated covers, dialogs
src/lib/              Supabase client, auth, Thai and English text, recommendation logic
supabase/migrations/  schema, security rules, protected functions, storage rules, realtime
supabase/seed.sql     demo data
e2e/                  browser tests
scripts/              database tests, demo passwords, release check
docs/                 decisions, test report, image sources, hosting guide
```

## How we built it

AI coding tools were part of our team. Claude Code wrote most of the code, tests and database rules from our
requirements and design direction. Codex reviewed the work independently, and every issue it found was fixed and
covered by a test. We made the product and design decisions, approved every change to the live system and tested the
app ourselves. `CLAUDE.md` contains the rules we gave the AI, for example never weaken security to make a test pass.

The app itself does not use AI. Recommendations are plain rules in `src/lib/recommend.ts`, and every suggestion
explains why it was made.

## Credits

Club names and venues come from the Office of International Affairs, Kasem Bundit University. KBYOU is a student
project and not an official KBU service. The orange colour is our own design, not official university branding.
Photos are from Unsplash, are illustrative and do not show KBU students. Sources are listed in
[docs/ASSETS.md](docs/ASSETS.md).
