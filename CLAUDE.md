# KBYOU — working agreement for agents

KBYOU (Keep Bonding With You — "More than classmates.") is Team Projector X's KBU Hackathon 2026 entry.
Discover → Connect → Join: activity discovery, organizer-approved joining, explainable buddy matching, private group chat.

## Stack
React 19 + Vite + TypeScript, Tailwind v4 (tokens in `src/index.css` `@theme`), Motion (`motion/react`), react-router,
Supabase (Postgres, Auth, Storage, Realtime). Local Supabase runs in Docker on **ports 544xx** (not the default 543xx).

## Commands
- `npx supabase start -x studio,edge-runtime,logflare,vector,imgproxy,supavisor` — local backend
- `npx supabase db reset` — re-apply migrations + `supabase/seed.sql` (demo data; times anchored to Asia/Bangkok)
- `npm run dev` — app on http://localhost:5173
- `npm test` — unit tests (vitest, `src/**/*.test.ts`)
- `npm run test:db` — integration tests against the running DB (RLS, capacity race, chat access, buddies)
- `npm run db:types` — regenerate `src/lib/database.types.ts` after any migration
- `npm run build` — type-check + production build

## Rules that must not regress
- Sensitive writes go through SECURITY DEFINER RPCs (`request_to_join`, `respond_join_request`, `send_buddy_request`,
  `mod_*` …). Never add an insert/update RLS policy on `participations`, `activity_join_requests`, `buddy_*`,
  `notifications`, `user_roles`, `chat_members`.
- `guard_activity` / `guard_organizer` triggers strip privileged columns when `current_user` is an API role.
- Student IDs live only in `private_identity` (owner-only RLS; moderators via audited `mod_reveal_student_id`).
- Chat attachments: private bucket `chat-attachments/<group>/<sender>/…`, served by signed URLs only.
- Never show success UI before the database confirms. Pending/failed states never reuse success motion.
- MBTI/zodiac are icebreakers only; never used for ranking.
- Demo people/activities are synthetic and labelled (`is_demo`, "(Demo)" names). Never fabricate research or survey data.
- Never put service-role keys or DB passwords in `VITE_*` vars or the repo. `.env.local` is git-ignored.
- Do not deploy, create paid resources or push to a public remote without Director authorization.

## Design language
Ivory/ink base, violet + lime accents, coral/sky secondary. Bricolage Grotesque (display) + Anuphan (UI, Thai+Latin).
Brand device: the Venn "overlap" — used for the mark and the buddy-connection moment only. Activity cards are tickets
(date stub + perforation). Covers are original generative art per category (`Cover.tsx`). No eyebrow labels, gradient
text, glassmorphism, emoji-as-icons or fake stats. Motion uses CSS/Motion; `MotionConfig reducedMotion="user"`.

## Docs
`docs/DECISIONS.md`, `docs/STATUS.md`, `docs/TEST_REPORT.md`, `docs/ASSETS.md` — keep current and concise.
