# KBYOU: working agreement for agents

KBYOU (Keep Bonding With You, "More than classmates.") is Team Projector X's KBU Hackathon 2026 entry.
Discover → Connect → Join: activity discovery, organizer-approved joining, explainable buddy matching, private group chat.

## Stack
React 19 + Vite + TypeScript, Tailwind v4 (tokens in `src/index.css` `@theme`), Motion (`motion/react`), react-router,
Supabase (Postgres, Auth, Storage, Realtime). Local Supabase runs in Docker on **ports 544xx** (not the default 543xx).

## Commands
- `npx supabase start -x studio,edge-runtime,logflare,vector,imgproxy,supavisor`: local backend
- `npx supabase db reset`: re-apply migrations + `supabase/seed.sql` (demo data; times anchored to Asia/Bangkok)
- `npm run dev`: app on http://localhost:5173
- `npm test`: unit tests (vitest, `src/**/*.test.ts`)
- `npm run test:db`: integration tests against the running DB (RLS, capacity race, chat access, buddies, review regressions)
- `npm run demo:credentials`: give each demo account a unique strong password (writes git-ignored `demo-credentials.local.md` + `supabase/demo-passwords.local.sql`); run after every `db reset`
- `npx playwright test`: browser suites in an isolated Chromium profile (needs dev server + fresh `db reset` + credentials)
- `npm run db:types`: regenerate `src/lib/database.types.ts` after any migration
- `npm run build`: type-check + production build

## Rules that must not regress
- Sensitive writes go through SECURITY DEFINER RPCs (`request_to_join`, `respond_join_request`, `send_buddy_request`,
  `mod_*` …). Never add an insert/update RLS policy on `participations`, `activity_join_requests`, `buddy_*`,
  `notifications`, `user_roles`, `chat_members`.
- `guard_activity` / `guard_organizer` triggers strip privileged columns when `current_user` is an API role.
- Student IDs live only in `private_identity` (owner-only RLS; moderators via audited `mod_reveal_student_id`).
- `club_id` only via `can_use_club`; `identity_verified` and organizer `verified/club_id` are moderator-only.
- Every new SQL function is NOT executable by API roles by default; add it to the explicit grant list only if the app calls it.
- Chat attachments: private bucket `chat-attachments/<group>/<sender>/…`, served by signed URLs only.
- Never show success UI before the database confirms. Pending/failed states never reuse success motion.
- MBTI/zodiac are icebreakers only; never used for ranking.
- Demo people/activities are synthetic and labelled (`is_demo`, "(Demo)" names). Never fabricate research or survey data.
- Never put service-role keys or DB passwords in `VITE_*` vars or the repo. `.env.local` is git-ignored.
- Do not deploy, create paid resources or push to a public remote without team lead authorization.

## Design language
"Orange Hour": ivory/ink base, KBYOU orange `#F45C19` as a FILL with ink text (white on orange fails AA); orange text uses
`brand-deep`. Peach for soft highlights. Bricolage Grotesque condensed (`h1`, `.font-poster`) for poster headlines +
Anuphan (UI, Thai+Latin). Brand device: two half-suns that join (`SunMark`, BondMoment, landing hero). Activity cards are
posters with a white date stub; covers are original generative art per category (`Cover.tsx`: pattern + rising half-sun).
The orange is our own design, not an official KBU colour code. No eyebrow labels, gradient text, glassmorphism,
emoji-as-icons or fake stats. Motion uses CSS/Motion; `MotionConfig reducedMotion="user"`.

## Docs
`docs/POST_HACKATHON_AUDIT.md` (findings + progress log), `docs/DECISIONS.md`, `docs/STATUS.md`, `docs/TEST_REPORT.md`,
`docs/ASSETS.md`, `docs/DEPLOYMENT_GUIDE.md`: keep current and concise. The judged version is tag `kbu-hackathon-2026-winner`; never move it.
