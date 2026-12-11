# KBYOU — More than classmates.

**Keep Bonding With You.** A KBU campus app that turns "that sounds fun" into actually going:
**Discover** an activity, **Connect** with someone to go with, **Join** a group that expects you.

Team Projector X · KBU Hackathon 2026 · Theme: *Life at KBU*

## Run it locally

Requirements: Node 22+, Docker Desktop running.

```bash
npm install
npx supabase start -x studio,edge-runtime,logflare,vector,imgproxy,supavisor   # first run pulls images
cp .env.example .env.local        # then paste the ANON_KEY printed by `npx supabase status`
npm run dev                       # http://localhost:5173
```

Demo accounts (synthetic — not real students). Run `npm run demo:credentials` to give each its own password; they are written to the git-ignored `demo-credentials.local.md`. Share privately only.

| Account | Use it to show |
|---|---|
| mali@demo.kbyou.app | Student; organizes "Open jam night" with pending requests; has a waiting buddy request |
| ploy@demo.kbyou.app | Verified organizer (badminton, clean-up) |
| kenji@demo.kbyou.app | New international student |
| mod@demo.kbyou.app | Moderator dashboard (reports, approvals, verification, audited student-ID lookup) |

Reset demo data any time: `npx supabase db reset`.

## Tests

```bash
npm test           # unit tests
npm run test:db    # integration tests against the local database (needs supabase running)
npm run build      # type-check + production build
```

## Project layout

```
supabase/migrations/   schema, RLS, security-definer functions, storage policies, realtime
supabase/seed.sql      labelled demo data; KBU clubs/venues attributed to KBU OIA
src/lib/               supabase client, generated DB types, auth, i18n (EN/TH), recommendation logic
src/components/        UI kit, ticket cards, generative covers, BondMoment, dialogs
src/pages/             Landing, Auth, Onboarding, Explore, ActivityDetail, ActivityForm, MyPlans,
                       Buddies, Chats, ChatRoom, Notifications, Profile, Moderation
scripts/               database integration tests
docs/                  decisions, status, test report, asset sources
```

## Deploying (requires Director authorization)

1. Create a Supabase project; run `npx supabase link` and `npx supabase db push` (do **not** run `seed.sql` on a
   public deployment unless the demo accounts' password is rotated).
2. In Vercel set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` only. Add an SPA rewrite (see `vercel.json`).
3. In Supabase Auth settings add the Vercel URL to Site URL / redirect URLs; enable email confirmation.
4. Keep the deployment protected (Vercel Deployment Protection) until privacy and moderation checks are signed off.
