# Deployment guide: Supabase + Vercel (free tier)

## Current production (verified 13 Dec 2026)
| Part | Value |
|---|---|
| App | https://kbyou.vercel.app (Vercel project `kbyou`), deployed from the CLI on 11 Dec 2026 from commit `479098e`. That commit has the same app code as the `v1.0.0-hackathon` tag (only README files differ). The live bundle has no v1.1.0 code. |
| Database | Supabase project `sxwkwyhdwbcvcopxjkud`: migrations 1 to 6 applied, migration 7 (`20261213000001_live_moderation`) **not** applied. Plus seed and `supabase/hosted-api-grants.sql`. |
| Auth | Email + password. Sign-up **open**, email confirmation **off** since 12 Dec (`mailer_autoconfirm: true`; the free mailer hit its rate limit). Plan to restore it: [EMAIL_CONFIRMATION_PLAN.md](EMAIL_CONFIRMATION_PLAN.md). |
| Check | `node scripts/hosted-verify.mjs sxwkwyhdwbcvcopxjkud`: 6/6 PASS on 11 Dec |

How this was checked: the deployment's `gitCommitSha` from the Vercel API, `npx supabase migration list` against the
project (read-only), and the public `/auth/v1/settings` endpoint.

To redeploy the app: Vercel dashboard → Deployments → Redeploy, or `npx vercel deploy --prod` from a clean checkout
of the commit you want. Database changes: add a migration, test it locally, then `npx supabase db push`.

Privileged secrets (database password, `service_role` / secret key, access tokens) are typed **by the team lead only**,
into the Supabase dashboard or a CLI prompt, never into chat, the repo, Vercel env vars or `VITE_*` variables.
The only values the frontend needs are the **Project URL** and the **anon / publishable key** (public by design; RLS protects data).

## 1. Create the project (dashboard)
supabase.com/dashboard → New project → Free plan → region *Southeast Asia (Singapore)* → name `kbyou`.
Store the database password in your password manager.

## 2. Apply the schema (your terminal, so the password prompt is yours)
```
! npx supabase login
! npx supabase link --project-ref <ref>
! npx supabase db push
```
`db push` applies `supabase/migrations/*` only (no seed). Then run `supabase/hosted-api-grants.sql`: new hosted
projects give `authenticated`/`service_role` no table access by default (the local stack does), so without it signed-in
users get "permission denied".
Before linking, confirm the project ref shown in the dashboard URL matches the project you intend to use, 
`.env.hosted.local` and earlier notes may still name an older project. `supabase migration list` after linking must
show 7 migrations, local and remote identical (latest `20261213000001_live_moderation`, which adds `chat_groups` to
Realtime so hidden messages leave open chats). Production runs 6 until migration 7 is pushed with the team lead's approval.

## 3. Load demo data (dashboard → SQL Editor)
1. Paste and run `supabase/seed.sql`.
2. Run `node scripts/demo-credentials.mjs --hosted` locally, then paste and run `supabase/demo-passwords.hosted.local.sql`
   (bcrypt hashes only). Plaintext is in `demo-credentials.hosted.local.md`: share privately. Hosted credentials are
   separate from local ones, so local `db reset` never changes what teammates use online.

## 4. Auth settings (dashboard → Authentication)
- URL Configuration → Site URL: the Vercel URL; Redirect URLs: `https://<vercel-url>/**` and `http://localhost:5173/**`.
  The `/**` matters: password reset links return to `/auth/reset` and confirmation links to `/auth`.
- Sign In / Providers → Email: **Confirm email** should be on for a real launch. The free built-in sender allows only a
  few emails per hour, so set up custom SMTP first (Authentication → Emails → SMTP settings). Production has it off for now.
- For a closed team test: turn **Allow new users to sign up** off; then only demo accounts (and users you invite) can sign in.

## 5. Vercel
Project env vars (Preview + Production): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
Protection (all free on Hobby, per Vercel docs checked 2026-12-11):
- Project → Settings → Deployment Protection → Vercel Authentication → **All Deployments** (covers the production domain too;
  the default "Standard Protection" leaves production public).
- Teammates: create **one Shareable Link** (Hobby allows one per account) from the deployment's Share menu and send it privately.
  Revoke by switching it back to "Only people with access". Password Protection is Pro-only, not used.
- Inside the app, teammates still need a demo account (private credentials). Data is never public: every table denies `anon`.

## 6. Verify the hosted deployment
`node scripts/hosted-verify.mjs <project-ref>` (reads `.env.hosted.local` + `demo-credentials.hosted.local.md`, prints PASS/FAIL only):
anon reads nothing, wrong password refused, demo sign-in, seeded data visible, migration 6 present, a write persists across
sessions (restored afterwards). Then sign in through the protected Vercel URL in a browser.

## Rollback
Each deploy is immutable in Vercel (promote a previous one). Database: migrations are additive. The judged build is tagged `v1.0.0-hackathon`.
