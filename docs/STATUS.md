# Status — 2026-12-11

## P0 (mandatory) — implemented and verified locally
- [x] Real Supabase email auth; labelled demo accounts; no fake SSO
- [x] Onboarding (profile, private student ID, interests, comfort prefs, optional MBTI/zodiac), editable in Profile
- [x] Explore: personalized picks with reasons, today/tomorrow/week, categories, search, spaces left, organizer verification
- [x] Activity details, request to join (with "match me with someone to go with"), organizer approve/decline
- [x] Create/edit activity with validation (client + DB), cover upload, university-approval request
- [x] My plans: going, pending, organizing (with review counts), past & cancelled
- [x] Buddies: explainable suggestions, requests, mutual acceptance, "go together" per activity, signature BondMoment
- [x] Group chat per activity: membership-gated, history, realtime + polling fallback, pending/failed send states
- [x] Responsive UI (desktop + mobile nav)

## P1 — implemented, partially verified
- [x] Notifications (realtime badge, page, mark read)
- [x] Moderator dashboard: reports, hide activity/message, university approval, organizer verification, audited student-ID lookup, audit log
- [x] Report + block (people, activities, messages)
- [x] Chat attachments (private bucket, type/size limits, signed URLs) — browser test pending
- [~] Thai UI: chrome, categories, statuses, notifications translated; long-form page copy still English

## Needs Director / team
- Hosted Supabase project + permission to deploy a **protected** Vercel preview (see README → Deploying)
- Decide whether demo accounts may exist on the shared deployment (rotate password if yes)
- KBU identity-provider access if SSO is wanted
- Human backend review of `supabase/migrations/*`

## Next
1. Keyboard + reduced-motion + moderator + attachment browser checks
2. Thai copy completeness for page bodies
3. Bundle split (supabase/motion vendor chunk)
4. Presentation demo script
