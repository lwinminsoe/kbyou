# KBYOU case study

**First prize, KBU Hackathon 2026.** Team Projector X, Kasem Bundit University, 11 to 12 December 2026.
Live: https://kbyou.vercel.app · Code: https://github.com/lwinminsoe/kbyou

## Problem

Students mostly stay within their own faculty, year and friend group, and activity news is scattered across many
chats. For many students, especially international ones, having nobody to go with is enough to stay home. KBU already
runs clubs and events; the gap is a safe way to find people to go with.

## What we built in two days

A web app in Thai and English, for phones and desktops, built around **Discover → Connect → Join**:

- **Discover:** activities ranked by the student's interests, languages, free time and group size, each with its
  reason ("Matches your interests", "Your buddy is going").
- **Connect:** buddy suggestions that show what two people have in common. Both must agree to connect.
- **Join:** the organizer approves each request. Only approved members can open the group chat.

Plus notifications, generated activity covers, and a moderator area with reports, hiding, verification and an
audited student ID lookup.

## Key decisions

| Decision | Why |
|---|---|
| Organizer approval before chat | Strangers can't read a group; everyone in it chose to be there. |
| Plain matching rules | Every suggestion can say why. MBTI and star signs are icebreakers only, never used to rank. |
| Security in the database | Row Level Security and permission-checked database functions hold even if someone bypasses the app. |
| Student IDs stored separately | Only the owner sees their ID. A moderator lookup needs a written reason and is logged. |
| Orange as a fill, not text | White on orange failed contrast checks, so orange fills carry dark text. |

## Stack

React 19 and TypeScript (Vite, Tailwind CSS, Motion) on Vercel; Supabase for Postgres, auth, file storage and
realtime chat. Diagram: [architecture.png](diagrams/architecture.png).

## Testing

Before judging, the full suite passed on a fresh database: 35 database and permission tests (including 5 people
approved at once for 2 places), 28 browser tests on desktop and mobile, 10 end-to-end journeys, and accessibility
scans with no serious issues.

After deployment, some pages went blank after menu clicks. We reproduced it with a slow-network click test (4 of 8
blank), traced it to the page transition and fixed it (0 of 8).

## Team

Lwin Min Soe (team leader), Thet Naing Oo (developer), Saw Aung Pyae Sone and Nang Nu Ra (designers), Suman
(presenter) and Kaung Kyaw Thant (tester). AI coding assistants were used as development tools for parts of the code,
tests and review; the team set the requirements and reviewed and tested every change. See [TEAM.md](TEAM.md).

## What we learned

- Test the way people actually use the app: the blank-page bug only appeared when clicking through the menu.
- Free tiers have limits that matter on demo day. The email sender's hourly limit forced us to switch email
  confirmation off, which is still open.
- Designing for privacy first (approval before chat, private IDs) made the judges' safety questions easy to answer.

## After the hackathon

Version 1.1.0 adds password reset and makes hidden messages leave open chats at once, with 36 database and 36 browser
tests passing. It is in `main` but not deployed yet. Next: a custom email sender so confirmation can be switched back
on for KBU addresses only, then a pilot with one student group. See [CHANGELOG.md](../CHANGELOG.md).
