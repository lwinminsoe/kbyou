<p align="center">
  <img src="docs/brand/banner.svg" alt="KBYOU, Keep Bonding With You. First Prize, KBU Hackathon 2026. Team Projector X, Kasem Bundit University." width="100%">
</p>

<p align="center">
  <a href="https://kbyou.vercel.app"><b>Live app</b></a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#our-process">Our process</a> ·
  <a href="#run-it-locally">Run it locally</a> ·
  <a href="docs/PORTFOLIO_CASE_STUDY.md">Case study</a>
</p>

KBYOU is a campus app for Kasem Bundit University students, teachers and staff. You find an activity, ask to join,
and once the organizer says yes you're in a private group chat with the people who are going. It also suggests
buddies and shows why you might get along, so nobody has to turn up alone.

Team **Projector X** designed and built KBYOU during the two-day KBU Hackathon 2026 (theme: Life at KBU), where it
won **first prize**.

## The problem

Most students stay inside their own faculty, year and friend group. Activity news is spread across many chats and
pages. For a lot of people, and especially international students, going to something alone is enough of a reason
to stay home. The activities already exist. Going alone is the hard part.

## Our process

We worked through the hackathon in five steps.

| Step | What we did |
|---|---|
| **Understand** | Started from what we saw on campus: students who don't know what's on, and who won't go alone. International and first-year students feel it most. |
| **Define** | Narrowed it to one question: how might a student join a campus activity without going alone, and feel safe doing it? |
| **Ideate** | Shaped the answer as Discover, Connect, Join. Chose organizer approval before anyone can read a group chat, and matching that always shows its reasons. |
| **Prototype** | Built the full flow as a working web app in Thai and English, for phones and desktops, with the security rules inside the database. |
| **Test** | Checked every flow on desktop and mobile with automated browser tests, database permission tests and accessibility scans, then demoed it live to the judges. |

The decisions that shaped the product:

- **Approval before chat.** Everyone in a group chose to be there, and strangers can't read it.
- **Reasons, not scores.** Suggestions say why ("Matches your interests", "Your buddy is going"). Matching uses plain
  rules you can read in [`src/lib/recommend.ts`](src/lib/recommend.ts).
- **Personality is for fun.** MBTI and star signs are conversation starters only and never rank anyone.
- **Privacy by default.** Student IDs never appear in the app. A moderator can look one up only with a written reason,
  and every lookup is logged.

## How it works

![Discover, Connect, Join, Communicate, Participate](docs/diagrams/how-it-works.png)

1. **Discover.** Activities matched to your interests, languages and free time, with the reason for each pick.
2. **Connect.** Buddy suggestions that show what you have in common. A connection only exists when both people say yes.
3. **Join.** You ask to join and the organizer approves, so everyone in a group chose to be there.
4. **Communicate.** A private group chat opens once you're in. Say hi, share a photo, agree where to meet.
5. **Participate.** Your plans live in one place, and you get a notification when something changes.

<p align="center">
  <img src="docs/brand/demo-walkthrough.gif" alt="Six steps in the real app: Explore, ask to join, organizer approves, group chats, buddy suggestions, moderation" width="80%">
  <br><sub>Real screens from the app with demo data. Six steps, three seconds each.</sub>
</p>

<p>
  <img src="docs/screenshots/desktop-05-explore.png" alt="Explore page on desktop" width="64%">
  <img src="docs/screenshots/mobile-12-chat-room.png" alt="Group chat on mobile" width="22%">
</p>

## Features

| For | What they can do |
|---|---|
| Everyone | Sign up and sign in with email, reset a forgotten password, set interests, languages, free time and group size. Thai and English. Phones and desktops. |
| Students | Explore with filters and explained matches. Ask to join, optionally "match me with someone to go with". My plans. Buddy suggestions and requests. Group chat with photos and files. Notifications. Block and report. |
| Organizers | Create, edit and cancel activities. Approve or decline requests. Remove a participant. Generated covers or your own photo. Verified organizer badge, given by a moderator. |
| Moderators | Report queue, hide messages and activities (hidden messages leave open chats at once), verify organizers and teacher or staff accounts, university approval, an audited student ID lookup and an audit log. |

Password reset and instant removal of hidden messages were added after the hackathon; they reach the live site
with the next deploy. Not built yet: account deletion, push notifications and KBU single sign-on. Email confirmation is switched off on
the live site for now, because the free email sender hit its hourly limit on judging day.

## Safety and privacy

- Only approved members can read a group chat or open its files.
- Chat files are private. They open through links that expire after 5 minutes, and moderators can open a file only
  after someone reports that message.
- Anyone can block or report. Reports are reviewed by people, not algorithms.
- Teacher and staff accounts show as unverified until a moderator confirms them.

The database enforces these rules itself, so they hold even if someone bypasses the app.

## Architecture

![KBYOU architecture: React app on Vercel, Supabase Auth, PostgreSQL with Row Level Security, protected functions, Realtime and Storage](docs/diagrams/architecture.png)

The browser talks to Supabase directly. Reads are filtered by Row Level Security. Sensitive actions such as joining,
approving, buddy requests and moderation never write to tables directly: they call database functions that check
permissions first. New messages, notifications and moderation changes arrive through Supabase Realtime.

## Tech stack

| Part | Tools |
|---|---|
| Frontend | React 19, TypeScript, Vite 8, Tailwind CSS 4, React Router 8, Motion, Lucide icons |
| Backend | Supabase: PostgreSQL with Row Level Security, Auth, Realtime, Storage |
| Hosting | Vercel (app) and Supabase (database), both on free plans |
| Testing | Vitest, Playwright on desktop and mobile, axe-core for accessibility, database permission tests, Oxlint, GitHub Actions |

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

The local database uses ports 544xx so it doesn't clash with other Supabase projects. Emails such as password resets
go to the local inbox at http://127.0.0.1:54424. `npm run build` makes the production build. Hosting it yourself:
[docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md).

## Tests

```bash
npm test                 # unit tests
npm run test:db          # database tests: permissions, privacy, capacity race, chat access, moderation
npx playwright test      # browser tests on desktop and mobile
npm run release:check    # all of the above, each on a fresh database, plus the production build
```

Last full run, 13 December 2026, on the local database:

| Suite | Result |
|---|---|
| Unit tests | 7 of 7 pass |
| Database: permissions, privacy, capacity race, chat access, moderation | 36 of 36 pass |
| Browser, desktop: screens, keyboard, accessibility, live chat, moderation, password reset, responsive | 28 of 28 pass |
| Browser, mobile: screens, accessibility (WCAG 2.2 AA), group info dialog | 8 of 8 pass |
| Smoke journeys, desktop and mobile | 5 of 5 each |
| Lint | 0 errors (11 warnings reviewed and documented) |

Details: [docs/TEST_REPORT.md](docs/TEST_REPORT.md).

## Project layout

```
src/pages/            Landing, Auth, Reset password, Onboarding, Explore, Activity, My plans, Buddies, Chats, Profile, Moderation
src/components/       UI parts, activity cards, generated covers, dialogs
src/lib/              Supabase client, auth, Thai and English text, recommendation rules
supabase/migrations/  schema, security rules, protected functions, storage rules, realtime
supabase/seed.sql     demo data
e2e/                  browser tests
scripts/              database tests, demo passwords, release check, brand asset scripts
docs/                 decisions, test report, deployment guide, team, case study, image sources, achievements
```

## Achievement

**First Prize, KBU Hackathon 2026.** Team Projector X, Kasem Bundit University, 11 to 12 December 2026.

<p align="center">
  <img src="docs/achievements/certificate-preview.jpg" alt="Certificate of Achievement: Winner of the KBU Hackathon 2026, presented to Projector X for the project KBYOU, Keep Bonding With You" width="70%">
  <br><sub>Digital copy of the printed certificate, cropped and evenly lit, nothing redrawn.
  The original photo is in <a href="docs/achievements/certificate-original.webp">docs/achievements</a>.</sub>
</p>

## Meet Projector X

The six members of Team Projector X, Kasem Bundit University. Photos come from each member's GitHub profile;
members without one are shown with their initials.

<table width="100%">
  <tr>
    <td align="center" width="33%">
      <a href="https://github.com/lwinminsoe"><img src="https://avatars.githubusercontent.com/u/228358789?v=4&s=200" width="96" height="96" alt="Lwin Min Soe"></a><br>
      <b>Lwin Min Soe</b><br>
      Team Leader<br>
      <sub><a href="https://github.com/lwinminsoe">@lwinminsoe</a></sub>
    </td>
    <td align="center" width="33%">
      <a href="https://github.com/ThetNaingOo2004"><img src="https://avatars.githubusercontent.com/u/124357461?v=4&s=200" width="96" height="96" alt="Thet Naing Oo"></a><br>
      <b>Thet Naing Oo</b><br>
      Developer<br>
      <sub><a href="https://github.com/ThetNaingOo2004">@ThetNaingOo2004</a></sub>
    </td>
    <td align="center" width="33%">
      <a href="https://github.com/Aung-Pyae-Sone8"><img src="https://avatars.githubusercontent.com/u/98427661?v=4&s=200" width="96" height="96" alt="Saw Aung Pyae Sone"></a><br>
      <b>Saw Aung Pyae Sone</b><br>
      Designer<br>
      <sub><a href="https://github.com/Aung-Pyae-Sone8">@Aung-Pyae-Sone8</a></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://github.com/sumanadk123"><img src="docs/team/sumanadk123.svg" width="96" height="96" alt="Suman"></a><br>
      <b>Suman</b><br>
      Presenter<br>
      <sub><a href="https://github.com/sumanadk123">@sumanadk123</a></sub>
    </td>
    <td align="center" width="33%">
      <a href="https://github.com/ikiiikii2003-gif"><img src="docs/team/ikiiikii2003-gif.svg" width="96" height="96" alt="Nang Nu Ra"></a><br>
      <b>Nang Nu Ra</b><br>
      Designer<br>
      <sub><a href="https://github.com/ikiiikii2003-gif">@ikiiikii2003-gif</a></sub>
    </td>
    <td align="center" width="33%">
      <a href="https://github.com/Louis-360"><img src="docs/team/Louis-360.svg" width="96" height="96" alt="Kaung Kyaw Thant"></a><br>
      <b>Kaung Kyaw Thant</b><br>
      Tester<br>
      <sub><a href="https://github.com/Louis-360">@Louis-360</a></sub>
    </td>
  </tr>
</table>

How credit appears in the git history: [docs/TEAM.md](docs/TEAM.md).

## Engineering decisions

- **Security lives in the database.** Row Level Security decides who can read what. Joining, approving, buddy requests
  and moderation run as database functions that check permissions first, so the rules hold even if someone skips the app.
- **Nothing looks done before it is.** The app shows success only after the database confirms the change.
- **Matching you can read.** Recommendations are plain rules in [`src/lib/recommend.ts`](src/lib/recommend.ts), not a
  model, so every suggestion can explain itself.
- **Small, boring stack.** One React app and one Supabase project, both on free plans, with no server of our own to run.
- **Tested on a fresh database.** `npm run release:check` resets the local database before every phase, so the tests
  never depend on leftovers from an earlier run.

The rules for everyone working on the code are in [CONTRIBUTING.md](CONTRIBUTING.md). We used AI coding assistants
(Claude Code and Codex) as development tools for parts of the implementation, testing and review. The team set the
requirements and reviewed and tested every change.

## Roadmap

| Done | Known limits | Next |
|---|---|---|
| Discover, join with approval, group chat, buddies, notifications, moderation, password reset, Thai and English | Email confirmation off on the live site. No account deletion. | A custom email sender so confirmation can be switched back on, KBU email only. A pilot with one student group. |

What changed in each release: [CHANGELOG.md](CHANGELOG.md). Known limitations: [SECURITY.md](SECURITY.md#known-limitations).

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
