<p align="center">
  <img src="docs/brand/banner.svg" alt="KBYOU, Keep Bonding With You. More than classmates. First Prize, KBU Hackathon 2026. Team Projector X, Kasem Bundit University." width="100%">
</p>

<p align="center">
  <a href="https://kbyou.vercel.app"><b>Live application</b></a> ·
  <a href="#product-demonstration">Demo video</a> ·
  <a href="#hackathon-presentation">Presentation</a> ·
  <a href="#technical-architecture">Architecture</a> ·
  <a href="#meet-projector-x">Team</a>
</p>

## Achievement

**First Prize, KBU Hackathon 2026** (theme: Life at KBU). KBYOU (Keep Bonding With You) by Team Projector X,
Kasem Bundit University, 11 to 12 December 2026. The results are listed on the
[official hackathon website](https://hackathon.kbu.ac.th/).

<p align="center">
  <img src="docs/achievements/team-award.jpg" alt="Team Projector X on stage receiving the winner's certificate, with the results screen reading Projector X, KBYOU, Keep Bonding With You, Winner" width="80%">
  <br><sub>Projector X receiving First Prize at the awards ceremony.</sub>
</p>

<p align="center">
  <img src="docs/achievements/certificate-preview.jpg" alt="Certificate of Achievement: Winner of the KBU Hackathon 2026, presented to Projector X for the project KBYOU, Keep Bonding With You" width="70%">
  <br><sub>Digital copy of the printed certificate, cropped and evenly lit, nothing redrawn.
  The original photo is in <a href="docs/achievements/certificate-original.webp">docs/achievements</a>.</sub>
</p>

## Overview

KBYOU is a web app for Kasem Bundit University students. It lists campus activities in one place, suggests people
with shared interests, and lets students ask to join an activity. Once the organizer approves, they get a private group
chat with everyone who is going. It works in Thai and English, on phones and desktops, and is built for students who
would rather not turn up alone, including international and first-year students.

## Product demonstration

<p align="center">
  <a href="https://canva.link/hpnj51d0ug00j6d"><img src="docs/demo/thumbnail.jpg" alt="Play the KBYOU demo video: the Discover scene, activities ranked with the reason for each" width="80%"></a>
  <br><sub>Our 73-second demo video, shown at the start of the presentation.
  <a href="https://canva.link/hpnj51d0ug00j6d">Watch it on Canva</a> or <a href="https://github.com/lwinminsoe/kbyou/releases/download/v1.0.0-hackathon/kbyou-demo-video.mp4">download the MP4</a> (7.6 MB).</sub>
</p>

The video explains the idea; the walkthrough below uses screens from the working app.

<p align="center">
  <img src="docs/brand/demo-walkthrough.gif" alt="Six steps in the real app: Explore, ask to join, organizer approves, group chats, buddy suggestions, moderation" width="80%">
  <br><sub>Screens from the real app with demo data: Explore, ask to join, organizer approval, group chat, buddies, moderation.</sub>
</p>

## Hackathon presentation

<p align="center">
  <a href="https://canva.link/hpnj51d0ug00j6d"><img src="docs/presentation/cover.jpg" alt="Title slide of the KBYOU hackathon presentation: KBYOU, Keep Bonding with You, Team Projector-X" width="50%"></a>
</p>

The 12-page deck we presented to the judges covers the problem, our target users, the solution, the technical
approach, potential impact, future plans and the team. [View the presentation](https://canva.link/hpnj51d0ug00j6d) on Canva.

## Problem and solution

University students often stay within their own friend group, faculty and year. Our presentation named four reasons,
and KBYOU answers each one:

| Problem | What KBYOU does |
|---|---|
| Activity news is scattered across group chats and pages, so announcements are missed | Explore lists activities in one place, with search, time and category filters, and notifications when something changes |
| Language barriers make it hard to find the right activity or people | The whole app is in Thai and English. Each activity lists the languages spoken, and matching takes your languages into account |
| It feels awkward to go alone | Buddy suggestions, an optional "match me with someone to go with" when asking to join, and a group chat before the day |
| It's hard to meet people beyond your own circle | Buddy suggestions show what you have in common with other students, whatever their faculty or year |

Our target users are all KBU students who want to meet other students through activities.

## Design thinking

| Stage | What we did |
|---|---|
| **Empathize** | Started from what we saw on campus: students who miss activities, and who won't go alone. International and first-year students feel it most. |
| **Define** | One question: how might a student join a campus activity without going alone, and feel safe doing it? |
| **Ideate** | Discover, Join, Connect. Organizer approval before anyone can read a group chat, and matching that always explains itself. |
| **Prototype** | A working web app in Thai and English, for phones and desktops, with the security rules inside the database. |
| **Test** | Automated browser, database and accessibility tests on desktop and mobile, then a live demo to the judges. |

## Core product experience

**Discover → Connect → Join → Communicate → Participate**

![Discover, Connect, Join, Communicate, Participate](docs/diagrams/how-it-works.png)

<table>
  <tr>
    <td width="50%" valign="top"><img src="docs/screenshots/readme/discover.jpg" alt="Explore page: activities picked for the student, with the reason for each" width="100%"><br><b>Discover.</b> Activities matched to your interests, languages and free time, each with its reason.</td>
    <td width="50%" valign="top"><img src="docs/screenshots/readme/activity.jpg" alt="Activity page: date, place, languages, places left and a Request to join button" width="100%"><br><b>Activity details.</b> Time, place, languages, places left and the organizer.</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="docs/screenshots/readme/buddies.jpg" alt="Buddies page: suggested students with shared interests" width="100%"><br><b>Connect.</b> Buddy suggestions show what you share. Both people must agree.</td>
    <td width="50%" valign="top"><img src="docs/screenshots/readme/approval.jpg" alt="Organizer view: join requests with Approve and Decline, and who's going" width="100%"><br><b>Join.</b> The organizer approves each request, so everyone in a group chose to be there.</td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/readme/mobile-chat.jpg" alt="Group chat on a phone" width="26%">
  &nbsp;
  <img src="docs/screenshots/readme/mobile-plans.jpg" alt="My plans on a phone: going, waiting for approval and organizing" width="26%">
  &nbsp;
  <img src="docs/screenshots/readme/mobile-thai.jpg" alt="Explore in Thai on a phone" width="26%">
  <br><sub><b>Communicate</b> in a private group chat once you're in. <b>Participate:</b> My plans shows what you're going to, waiting on or hosting. Every screen also works in Thai.</sub>
</p>

Organizers create, edit and cancel activities and can remove a participant. Moderators work through a report queue,
hide messages and activities, verify organizers and staff accounts, and can look up a student ID only with a written
reason, which is logged. Anyone can block or report.

## Technical architecture

![KBYOU architecture: React app on Vercel, Supabase Auth, PostgreSQL with Row Level Security, protected functions, Realtime and Storage](docs/diagrams/architecture.png)

- **Frontend.** A single-page React and TypeScript app built with Vite and served by Vercel. It talks to Supabase
  directly; there is no server of our own.
- **Database.** PostgreSQL on Supabase. The schema, security rules and functions live in `supabase/migrations/`.
- **Authentication.** Supabase Auth with email and password.
- **Row Level Security.** All 19 tables have policies that decide who can read and write each row. Joining, approving,
  buddy requests and moderation never write to tables directly: they call database functions that check permissions
  first, so the rules hold even if someone bypasses the app.
- **Realtime.** New messages, notifications and moderation changes reach open screens through Supabase Realtime.
- **Storage.** Profile photos and activity covers are public. Chat files are private and open through links that
  expire after 5 minutes.
- **Moderation.** Reports, hiding and verification run through permission-checked functions, and moderator actions are
  written to an audit log. Student IDs are kept in a separate table that only their owner can read.
- **Deployment.** Vercel builds and hosts the app; Supabase hosts the database. Steps are in
  [docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md).

## Technology stack

| Area | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite 8, Tailwind CSS 4, React Router, Motion |
| Backend | Supabase: PostgreSQL, Authentication, Realtime, Storage, Row Level Security |
| Testing and quality | Vitest, Playwright (desktop and mobile), axe-core, Oxlint, GitHub Actions |
| Hosting | Vercel (app), Supabase (database) |

## Engineering quality

Last full run: 13 December 2026, `npm run release:check`, each phase on a freshly reset local database.

| Check | Result |
|---|---|
| Production build | Passes |
| Unit tests | 7 of 7 |
| Database integration tests: permissions, privacy, capacity race, chat access, moderation | 36 of 36 |
| Browser tests, desktop: screens, keyboard, live chat, moderation, password reset, responsive | 28 of 28 |
| Browser tests, mobile | 8 of 8 |
| End-to-end journeys, desktop and mobile | 5 of 5 each |
| Accessibility (axe-core: WCAG 2.1 AA desktop, 2.2 AA mobile) | No serious or critical issues |
| Dependency audit (`npm audit`) | 0 vulnerabilities |
| Lint (Oxlint) | 0 errors, 11 reviewed warnings |

GitHub Actions runs lint, unit tests and the build on every push to `main` and every pull request. Details:
[docs/TEST_REPORT.md](docs/TEST_REPORT.md).

**Security controls:** Row Level Security on every table, permission-checked database functions for sensitive
actions, private chat files with short-lived links, organizer approval before chat access, block and report, and an
audited student ID lookup. The browser only ever holds the public anon key.

### Live and not yet deployed

| Where | What |
|---|---|
| **Live** at [kbyou.vercel.app](https://kbyou.vercel.app) | The build judged at the hackathon: commit `479098e`, the same app code as [v1.0.0-hackathon](https://github.com/lwinminsoe/kbyou/releases/tag/v1.0.0-hackathon), with database migrations 1 to 6. A hidden message disappears for people who open or reload the chat. |
| **In `main`, not deployed yet** ([v1.1.0](https://github.com/lwinminsoe/kbyou/releases/tag/v1.1.0)) | Password reset, clear messages for expired email links, and hidden messages leaving chats that are already open. Going live needs database migration 7 and a redeploy. Checked 13 December 2026. |

### Known limitations

- **Email confirmation is off on the live site.** The free email sender hit its hourly limit on judging day, so we
  switched confirmation off. Until a custom sender is set up, an account can be created with an email address the
  person doesn't own. Each account still sees only what Row Level Security allows.
  [Plan to turn it back on](docs/EMAIL_CONFIRMATION_PLAN.md).
- No account deletion, push notifications or KBU single sign-on yet.
- Profile photos and activity covers are in public storage.

KBYOU is a hackathon prototype, not a production university service. Next steps: deploy v1.1.0, add a custom email
sender so confirmation can be switched back on for KBU addresses only, then a pilot with one student group. See
[SECURITY.md](SECURITY.md#known-limitations) and [CHANGELOG.md](CHANGELOG.md).

## Meet Projector X

<p align="center">
  <img src="docs/brand/projector-x-logo.webp" alt="Projector X hackathon team logo" width="140">
</p>

<p align="center">
  <img src="docs/team/projector-x-team.webp" alt="The six members of Team Projector X standing together at the KBU Hackathon 2026 venue" width="80%">
  <br><sub>Team Projector X at the KBU Hackathon 2026. Photo from the <a href="https://hackathon.kbu.ac.th/">official hackathon website</a>.</sub>
</p>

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

Pictures are each member's own GitHub avatar; members without one are shown with their initials.
How credit appears in the git history: [docs/TEAM.md](docs/TEAM.md).

## Getting started

**Requirements:** Node.js 22 or newer, npm, and Docker Desktop (for the local Supabase database).

```bash
npm install
npx supabase start -x studio,edge-runtime,logflare,vector,imgproxy,supavisor   # local database
cp .env.example .env.local      # then paste the anon key shown by `npx supabase status`
npx supabase db reset           # schema and demo data
npm run demo:credentials        # demo passwords, written to a git-ignored file
npm run dev                     # http://localhost:5173
```

The local database uses ports 544xx so it doesn't clash with other Supabase projects. Emails such as password resets
go to the local inbox at `http://127.0.0.1:54424`.

```bash
npm test                 # unit tests
npm run test:db          # database integration tests
npx playwright test      # browser tests, desktop and mobile
npm run lint             # Oxlint
npm run build            # production build in dist/
npm run release:check    # all of the above, each on a fresh database
```

Hosting your own copy: [docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md). Working on the code:
[CONTRIBUTING.md](CONTRIBUTING.md). Reporting a security problem: [SECURITY.md](SECURITY.md).

<details>
<summary>Demo accounts and project layout</summary>

Demo people and activities are made up and marked "(Demo)". Passwords for the live site are shared privately by the
team; locally, `npm run demo:credentials` sets them.

| Account | What to try |
|---|---|
| `kenji@demo.kbyou.app` | New international student. Ask to join an activity. |
| `ploy@demo.kbyou.app` | Verified organizer. Approve join requests. |
| `mali@demo.kbyou.app` | Organizer with requests waiting, and a buddy request. |
| `mod@demo.kbyou.app` | Moderator. Reports, verification and the audit log. |

```
src/pages/            Landing, Auth, Reset password, Onboarding, Explore, Activity, My plans, Buddies, Chats, Profile, Moderation
src/components/       UI parts, activity cards, generated covers, dialogs
src/lib/              Supabase client, auth, Thai and English text, recommendation rules
supabase/migrations/  schema, security rules, protected functions, storage rules, realtime
supabase/seed.sql     demo data
e2e/                  browser tests
scripts/              database tests, demo passwords, release check, brand asset scripts
docs/                 achievements, presentation, diagrams, screenshots, team, test report, deployment guide
```

</details>

## Credits and license

Club names and venues come from the Office of International Affairs, Kasem Bundit University. KBYOU is a student
project and not an official KBU service. The orange colour is our own design, not official university branding.
Activity photos are from Unsplash, are illustrative and don't show KBU students; sources are in
[docs/ASSETS.md](docs/ASSETS.md). Fonts: Bricolage Grotesque and Anuphan (SIL Open Font License). AI coding
assistants (Claude Code and Codex) were used as development tools for parts of the implementation, tests and review;
the team set the requirements and reviewed and tested every change.

**License:** none chosen yet, so all rights are reserved by the team for now.
