# Hosted Supabase + Vercel setup (free tier)

Privileged secrets (database password, `service_role` / secret key, access tokens) are typed **by the Director only**,
into the Supabase dashboard or a CLI prompt — never into chat, the repo, Vercel env vars or `VITE_*` variables.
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
Before linking, confirm the project ref shown in the dashboard URL matches the project you intend to use —
`.env.hosted.local` and earlier notes may still name an older project. `supabase migration list` after linking must
show 6 migrations, local and remote identical (latest `20261211000006_attachment_moderation_scope`).

## 3. Load demo data (dashboard → SQL Editor)
1. Paste and run `supabase/seed.sql`.
2. Run `node scripts/demo-credentials.mjs --hosted` locally, then paste and run `supabase/demo-passwords.hosted.local.sql`
   (bcrypt hashes only). Plaintext is in `demo-credentials.hosted.local.md` — share privately. Hosted credentials are
   separate from local ones, so local `db reset` never changes what teammates use online.

## 4. Auth settings (dashboard → Authentication)
- URL Configuration → Site URL: the Vercel URL; Redirect URLs: Vercel URL + `http://localhost:5173`.
- Sign In / Providers → Email: keep **Confirm email** on.
- For a closed team test: turn **Allow new users to sign up** off; then only demo accounts (and users you invite) can sign in.
  The free built-in email sender is rate-limited, so closed sign-up also avoids lost confirmation emails.

## 5. Vercel
Project env vars (Preview + Production): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
Protection (all free on Hobby, per Vercel docs checked 2026-12-11):
- Project → Settings → Deployment Protection → Vercel Authentication → **All Deployments** (covers the production domain too;
  the default "Standard Protection" leaves production public).
- Teammates: create **one Shareable Link** (Hobby allows one per account) from the deployment's Share menu and send it privately.
  Revoke by switching it back to "Only people with access". Password Protection is Pro-only — not used.
- Inside the app, teammates still need a demo account (private credentials). Data is never public: every table denies `anon`.

## 6. Verify the hosted deployment
`node scripts/hosted-verify.mjs <project-ref>` (reads `.env.hosted.local` + `demo-credentials.hosted.local.md`, prints PASS/FAIL only):
anon reads nothing, wrong password refused, demo sign-in, seeded data visible, migration 6 present, a write persists across
sessions (restored afterwards). Then sign in through the protected Vercel URL in a browser.

## Rollback
Each deploy is immutable in Vercel (promote a previous one). Database: migrations are additive; `git` tag `phase02-stable` marks the reviewed state.
