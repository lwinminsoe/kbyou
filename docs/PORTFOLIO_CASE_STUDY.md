# KBYOU case study

**First prize, KBU Hackathon 2026.** Team Projector X, Kasem Bundit University, 11 to 12 December 2026.
Live: https://kbyou.vercel.app · Code: https://github.com/lwinminsoe/kbyou

## In one line

A campus app where students find activities, ask to join, and get a private group chat with the people going, so
nobody has to show up alone.

## The problem

Students tend to stay in their own faculty, year and friend group. Activity news is scattered across group chats and
pages. For many students, and especially international students, going alone is reason enough to stay home. KBU
already has clubs and events. What's missing is an easy, safe way to go with someone.

> Team note: add how you checked this (conversations with classmates, your own experience as international
> students, anything you observed). Only include what really happened.

## What we built

The flow is **Discover → Connect → Join**:

- **Discover:** Explore lists activities matched to each student's interests, languages, free time and preferred
  group size, and says why each one was picked ("Matches your interests", "Your buddy is going").
- **Connect:** buddy suggestions show what two people have in common. A connection needs both to say yes.
- **Join:** students ask to join, and the organizer approves. Only then does the private group chat open.

Around that: notifications, Thai and English, generated activity covers, a moderator area (reports, hiding,
verification, audited student ID lookup) and a mobile layout for every screen.

## Decisions that mattered

| Decision | Why |
|---|---|
| Organizer approval before chat | Everyone in a group chose to be there, and strangers can't read a chat. |
| Rules, not AI, for matching | Students can see why something was suggested. MBTI and star signs are icebreakers only, never used to rank. |
| Security inside the database | Sensitive writes go through database functions and Row Level Security, so the rules hold even if someone bypasses the app. |
| Student IDs kept separate | Only the owner can see their own ID. A moderator lookup needs a written reason and is logged. |
| Orange as a fill, not text colour | White on orange failed contrast checks, so orange fills carry dark text and orange text uses a deeper shade. |

## Architecture

React 19 + TypeScript app (Vite, Tailwind CSS, Motion) on Vercel. Supabase provides Postgres with Row Level Security,
email and password auth, Storage for photos and private chat files, and Realtime for live chat and notifications.
Diagram: [architecture.png](diagrams/architecture.png).

## Quality

Before judging, the full suite passed on a fresh database: 35 database and security tests (including a race test
with 5 people approved at once for 2 places), 28 browser tests on desktop and mobile, 10 full user journeys,
and accessibility scans (WCAG 2.1 AA on desktop, 2.2 AA on mobile) with no serious issues. Details:
[TEST_REPORT.md](TEST_REPORT.md).

After deployment, a production-only bug appeared: some pages went blank after clicking the menu. We reproduced it
with a slow-network click test (4 of 8 blank), found the cause in the page transition, and fixed it (0 of 8).

## How we worked

Six members. The team researched the problem, defined the product and its rules, made the design decisions, and
directed and reviewed the build. AI coding assistants (Claude Code and Codex) were used as development tools for parts
of the implementation, testing and review. Every change was reviewed and tested before it reached the live app. See [TEAM_CONTRIBUTIONS.md](TEAM_CONTRIBUTIONS.md) for who did what.

## What we learned

- Test the way people use the app. Our blank-page bug only showed up when clicking through the menu, not when
  opening pages directly.
- Free services have limits that matter on demo day. The free email sender hit its rate limit during judging,
  so we turned email confirmation off. That fix needs undoing properly later.
- Starting from privacy (approval before chat, private IDs) made the judges' safety questions easy to answer.

> Team note: add your own lessons here.

## What's next

Custom email sender with confirmation back on and KBU email only, and a small pilot with one student group.
(Password reset and instant removal of hidden messages were added after the hackathon.) Full list:
[POST_HACKATHON_AUDIT.md](POST_HACKATHON_AUDIT.md).

## Short descriptions

**GitHub / CV (one line):**
KBYOU, campus activity app (React, TypeScript, Supabase). First prize, KBU Hackathon 2026, Team Projector X.

**LinkedIn / portfolio (short paragraph):**
KBYOU helps Kasem Bundit University students find activities and people to go with. Students discover matched
activities, ask to join, and get a private group chat once the organizer approves. Built with React, TypeScript and
Supabase, with security rules enforced in the database, Thai and English, and tested on desktop and mobile. Won first
prize at KBU Hackathon 2026 with Team Projector X. My role: (write your own).

**Internship applications:** use the paragraph above, then one or two sentences on the part you personally did.
