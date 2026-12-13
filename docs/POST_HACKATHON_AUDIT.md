# Post-hackathon audit and engineering report

Started 13 Dec 2026, the day after KBYOU won first prize at KBU Hackathon 2026. This one file is the audit, the
engineering report and the progress log, so another person (or agent) can pick the work up from here.

## 1. Starting point

| Item | State on 13 Dec 2026 |
|---|---|
| Submitted version | `creative-final` at `904c204` (the link the team submitted, judged 12 Dec). Tagged **`kbu-hackathon-2026-winner`**. |
| Live app | https://kbyou.vercel.app, built from `479098e` (tag `final-candidate-2`). `904c204` adds documentation only (verified with `git diff --name-only 479098e 904c204`). |
| `main` | `7dd5906` (release candidate 1). Older than the submission; left untouched. |
| Post-hackathon work | Branch **`post-hackathon`**, created from `904c204`. |
| Working tree | Clean apart from the untracked `.claude/launch.json` (local preview config, not committed). |
| Remote | `github.com/lwinminsoe/kbyou`, public. |
| Project rules | `CLAUDE.md`: rules that must not regress, design language, commands. |

## 2. Architecture (verified from the repository)

| Layer | What is used | Where |
|---|---|---|
| Language | TypeScript 7 (app), SQL (PL/pgSQL), Node scripts | `src/`, `supabase/migrations/`, `scripts/` |
| UI | React 19, React Router 8, Tailwind CSS 4, Motion 15, Lucide icons | `src/pages`, `src/components`, `src/index.css` |
| State | React state and context only (`AuthProvider`, `I18nProvider`, toast); a small `useAsync` loader | `src/lib/auth.tsx`, `src/lib/i18n.tsx`, `src/lib/hooks.ts` |
| Data access | `@supabase/supabase-js` straight from the browser. Reads go through Row Level Security; every sensitive write is a SECURITY DEFINER function (RPC). | `src/lib/supabase.ts`, migrations 1 to 7 |
| Backend | Supabase: Postgres, Auth (email + password, password reset), Storage (2 public buckets, 1 private), Realtime (`messages`, `notifications`, `chat_groups`) | `supabase/` |
| Recommendations | Plain rules in the browser (shared interests, language, free time, group size, buddies going). No AI. | `src/lib/recommend.ts` |
| Languages | English and Thai, own dictionary | `src/lib/i18n.tsx` |
| Build | Vite 8, `tsc -b` | `vite.config.ts` |
| Hosting | Vercel (static SPA, security headers in `vercel.json`), Supabase free tier | `vercel.json` |
| Tests | Vitest, Playwright + axe-core, a Node DB integration suite, Oxlint, `release:check` | `src/**/*.test.ts`, `e2e/`, `scripts/` |
| Package manager | npm (`package-lock.json`) | |

Data flow: browser (React) → supabase-js → PostgREST / RPC → Postgres with RLS and triggers →
Realtime pushes new chat messages and notifications back. Files: browser → Storage (path checked by storage
policies) → private chat files are read only through short-lived signed URLs.

## 3. Quality gates run on 13 Dec 2026

| Gate | Before (winning version, re-run today) | After (this branch) |
|---|---|---|
| Type-check + production build | PASS (main chunk 650 kB / 200 kB gzip) | PASS (same chunk size; the reset page is its own small chunk) |
| Unit tests (Vitest) | PASS 7/7 | PASS 7/7 |
| Lint (Oxlint) | 0 errors, 18 warnings | 0 errors, 11 warnings (section 5.3) |
| `npm audit` (all, production only) | 0 vulnerabilities | 0 vulnerabilities |
| Database integration + RLS | PASS 35/35 | PASS 36/36 |
| Browser, desktop suites | PASS 20/20 | PASS 28/28 (8 new) |
| Smoke journeys, desktop / mobile | PASS 5/5, 5/5 | PASS 5/5, 5/5 |
| Browser, mobile suites | PASS 8/8 | PASS 8/8 |
| Secret scan of changed files | 0 hits | 0 hits (16 demo passwords, key patterns) |
| Live site | Read-only queries only | No writes. Not deployed. |

All browser and database runs used `npm run release:check` on the local, disposable database (fresh reset before each
phase). No test was skipped or retried. NOT RUN: real phones, Safari/iOS, screen readers, the hosted project with
this branch (not deployed).

## 4. Findings

Severity: P0 critical, P1 high, P2 medium, P3 low. No P0 or P1 was found in this pass. The pre-hackathon reviews
(history/BACKEND_REVIEW.md, TEST_REPORT.md) already closed the earlier P0 and P1 findings, each with a regression test.

| ID | Area | Finding | Impact | Recommended fix | Status |
|---|---|---|---|---|---|
| P2-1 | Auth (live config) | Email confirmation is **off** on the hosted project (turned off on 12 Dec because the free Supabase mailer hit "email rate limit exceeded" during judging). Anyone can register any address, including someone else's. | A person can make an account in another person's email address. Data access is unchanged: RLS still limits each account to its own rows. | Add free custom SMTP (for example a free-tier transactional mail service), turn confirmation back on, and restrict sign-up to KBU email domains. | Open. Needs the team lead (account settings). |
| P2-2 | Product | No password reset. | A user who forgets their password is locked out. | Supabase `resetPasswordForEmail` plus an "update password" screen. Depends on P2-1 (mail must work). | **Fixed** on this branch (section 5). Live after deploy; the hosted Redirect URLs must allow `/auth/reset`. |
| P2-3 | Chat | A message hidden by a moderator stays on screen for members who already have the chat open, until they reload. Root cause: `ChatRoom.tsx` listens to `INSERT` only, and Realtime (correctly) does not send a row the member can no longer read. | The hidden text stays visible to people already looking at it. Nothing new leaks: reloads and new viewers never receive it. | `mod_hide_message` stamps `chat_groups.moderated_at`; open chats listen for that and reload. | **Fixed** on this branch (migration 7). Live after the migration is pushed. |
| P2-4 | Live data | Test activities with placeholder names were created on the live site during the event. | Looks unfinished to visitors. | Plan in section 6.1. | Open. Live data; not changed without approval. |
| P2-5 | Docs | STATUS.md and the deployment guide still said sign-ups were closed and confirmation on. | Wrong instructions. | Updated. | **Fixed** (this branch) |
| P3-1 | Code quality | 18 Oxlint warnings. | None seen by users. | Reviewed one by one (section 5.3). | **7 resolved, 11 kept with reasons.** Lint: 0 errors, 11 warnings. |
| P3-2 | Performance | One 650 kB entry chunk (React, Motion, supabase-js). Pages are already split. | Slower first load on weak phones. Not measured on devices. | Measure first, then consider a vendor split or lazy Motion features. | Accepted, documented |
| P3-3 | Storage | Avatars and covers are public buckets (known, see history/BACKEND_REVIEW.md). | Anyone with a file URL can download it. | Private buckets with signed URLs if the team wants photos hidden. | Accepted earlier |
| P3-4 | Licensing | The repository has no LICENSE file. | Others have no stated rights to reuse the code. | The team chooses a license. Not selected automatically. | Needs team decision |

Security review notes (no issues found):
- No secrets in the repository or its history. Checked by tracked-file search and by testing every demo password against
  `git log -p` on 11 Dec; `.env*`, `*.local.md` and `*.local.sql` are git-ignored.
- The frontend only receives the publishable key; `VITE_*` holds no privileged value.
- The redirect after sign-in comes from router state, not the URL, so there is no open redirect.
- No `dangerouslySetInnerHTML` in the app. Chat text is rendered as React text.
- Sensitive writes stay behind SECURITY DEFINER functions; no new insert/update RLS policies were added.

## 5. What changed on this branch

| Change | Why |
|---|---|
| Tag `kbu-hackathon-2026-winner`, branch `post-hackathon` | Keep the judged version exactly as it was. |
| `docs/achievements/`: original certificate photo, restored copy (PNG, archival), README preview (JPG) | The award, with the original kept next to the cleaned copy. Restoration is deterministic (crop, illumination flattening, a mild contrast curve, light sharpening). Nothing was redrawn. |
| `docs/brand/banner.svg` | Animated README header (CSS animation, the app's own fonts embedded as subset WOFF2, still under `prefers-reduced-motion`). |
| `docs/brand/social-preview.png` | 1280×640 image for GitHub's social preview setting. |
| `docs/brand/demo-walkthrough.gif` | Six steps of the real flow, built from the real screenshots in `docs/screenshots` (no mock-ups). |
| `scripts/brand/` | The scripts that make the assets above, so they can be rebuilt. |
| README, TEAM_CONTRIBUTIONS, PORTFOLIO_CASE_STUDY, DEPLOYMENT_GUIDE (was HOSTED_SETUP), STATUS, TEST_REPORT | Documentation for the post-hackathon state. |
| CONTRIBUTING.md, SECURITY.md, `.github/` templates, CI workflow | Standard repository maintenance. CI runs only what works without secrets: lint, unit tests and build. |

### 5.1 Phase 2 engineering (13 Dec, uncommitted until approved)

| Change | Files | Test |
|---|---|---|
| Hidden messages leave open chats at once (P2-3). `mod_hide_message` stamps `chat_groups.moderated_at`; `chat_groups` joins the Realtime publication; members (RLS: members only) get the UPDATE and reload. After a dropped connection the chat reloads once it is back. No new function, grant or write policy. | migration `20261213000001_live_moderation.sql`, `ChatRoom.tsx` | DB: `live moderation` (members see the stamp, cannot read the hidden text, outsiders see nothing, members cannot write the stamp, restore works, non-moderators refused). Browser: `moderation-live.spec.ts` (disappears live with exactly one reload request, normal messages still arrive, stays hidden after reload and through the API, a real disconnect and reconnect does not bring it back). The live test was confirmed to **fail** without the fix. |
| Password reset (P2-2): "Forgot password?" sends a reset link; `/auth/reset` shows the form only for a session that came from a recovery link (kept across a reload for that tab); success only after the server confirms. The reply never says whether an account exists, including when a repeat request is rate limited. | `Auth.tsx`, `ResetPassword.tsx`, `App.tsx`, `supabase.ts` | `auth.spec.ts`: no enumeration, full reset from the real email in the local inbox (validation, reload, new password works, old one fails), used link refused, no form without a link, expired link explained, unconfirmed account can resend (server reply simulated, request body checked). |
| Auth errors: expired or used links explained once; "email not confirmed" offers a resend; friendly rate-limit and same-password messages, in Thai too. Sign-up confirmation now returns to `/auth` (was `/onboarding`; signed-in users are still sent on to onboarding). | `Auth.tsx`, `supabase.ts` | `auth.spec.ts`, existing session and smoke suites |
| Chat reliability found in review: overlapping reloads apply only the newest and keep messages that arrived meanwhile; leaving a chat no longer leaves a 5 s poll running (existed before this branch); a hidden message no longer scrolls the reader to the bottom. | `ChatRoom.tsx` | `moderation-live.spec.ts`, smoke group chat, flows live chat |
| Accessibility found in review: focus moves to the email field when switching to and from reset, and to the heading of each success panel; 40 px target for "Forgot password?". | `Auth.tsx`, `ResetPassword.tsx` | axe suites, keyboard suite |
| Lint (P3-1): 7 resolved. | `ChatRoom.tsx` (day separator no longer mutates during render; the message-loading warning cleared with the reload fix), `ActivityForm.tsx` (default start time in a lazy initializer), 4 e2e files (`test.info()` instead of an empty pattern) | lint, full suite |

### 5.2 Independent review

Three separate review agents read the change set (security/auth/database, frontend/UX/maintainability, testing). None
found a P0 or P1. Verified and fixed: the expired-link banner reappearing after sign-out (P2), a polling timer left
running after leaving a chat (P2, older than this branch), out-of-order chat reloads, a reload stranding the reset
form, stale "unconfirmed" state across tabs, focus loss, the rate-limit enumeration signal, and five test weaknesses
(reconnect test now proves the connection dropped, test messages cleaned up before screenshots, Mailpit check no
longer depends on clock agreement, serial mode limited to the two dependent tests, fewer sign-ins). Not changed:
asking for the current password when changing it (`secure_password_change`) is a live auth setting, listed in
section 6.

### 5.3 Lint warnings kept (11)

| Rule | Where | Why it stays |
|---|---|---|
| `only-export-components` (7) | `i18n.tsx`, `auth.tsx`, `toast.tsx`, `ProfileEditors.tsx` | Provider and hook live together by design; the rule only affects hot reload in development. |
| `set-state-in-effect` (2) | `Profile.tsx`, `ActivityForm.tsx` | Filling a form from loaded data. Rewriting would change working flows for no user-visible gain. |
| `purity` (1) | `Explore.tsx` | `Date.now()` inside a memo for "starting soon"; harmless. |
| `use-memo` (1) | `hooks.ts` | `useAsync` passes the caller's dependency list on purpose. |

### 5.4 Docker on this machine

Docker Desktop exited during start-up ("initializing Inference manager … The file cannot be accessed by the system").
Cause: stale Unix socket files left in `%LOCALAPPDATA%\Docker\run` after an unclean shutdown. Fix: that folder was
renamed (not deleted) to `run.backup-20261213` and Docker started normally. No containers, volumes or settings
were touched.

## 6. Needs a person

1. **Push** the `post-hackathon` branch and tag, and open the pull request into `main` (public repository).
2. **Team details** for the README and TEAM_CONTRIBUTIONS.md: names, roles, contributions, GitHub and LinkedIn of all six members.
3. **License** choice (P3-4).
4. **Auth**: custom SMTP + confirmation back on (P2-1). Add `https://kbyou.vercel.app/**` to Redirect URLs before
   deploying password reset. Optional: `secure_password_change` (asks for a recent sign-in before a password change).
5. **Deploy**: push migration 7 to the hosted project, then deploy the app (both need approval).
6. **Live clean-up** of placeholder activities (P2-4, plan in 6.1).
7. **GitHub settings** (owner only): description, topics, social preview upload, collaborator invites. Suggested values are in TEAM_CONTRIBUTIONS.md.

### 6.1 Live clean-up plan (not run)

Seven published activities on the live site belong to demo or team-controlled accounts and have placeholder titles or
were rehearsals (ids below). Seven more come from real people's accounts; those are theirs to cancel and are not
listed here. Method: the host, or the moderator account (moderators may cancel any activity), opens each one and
presses **Cancel activity**. That runs `cancel_activity`, which notifies anyone who asked to join, declines pending
requests and makes the chat read-only. A plain SQL `update … set status = 'cancelled'` is not recommended: it skips
the notifications and leaves requests pending.

| Title | Host account | id |
|---|---|---|
| fakkk | Kenji (demo) | `f08bb545-5637-48af-8769-dc5274ab6f3c` |
| blah | Mali (demo) | `35852e91-3a55-4577-bdaa-b4374c4e6aeb` |
| gym | Kenji (demo) | `7e3a82dd-c262-40b8-bab2-9aa399bf6acb` |
| Social | Kenji (demo) | `46648eab-f17f-44d4-82be-6061d6b02e4e` |
| coffee | Moderator (demo) | `aee78974-968b-4248-8718-2ed82a29e879` |
| Evening futsal 5 v 5 | Ajarn Lin (demo, team rehearsal) | `3a07c5f7-b777-44b1-ac99-94322053e641` |
| Morning jog around campus | Ajarn Lin (demo, team rehearsal) | `caf690d7-2299-400e-8dca-1a58e06949f5` |

Two of them have one pending join request each; cancelling through the app tells those people.

## 7. License options (team decision, nothing selected)

| | Keep all rights (today) | MIT | Apache 2.0 |
|---|---|---|---|
| Can others read the code? | Yes, the repository is public | Yes | Yes |
| Can others copy, change or reuse it? | No, not without the team's permission | Yes, for anything, including commercial use | Yes, for anything, including commercial use |
| What they must do | n/a | Keep the copyright and license notice | Keep the notice, state significant changes, include NOTICE if there is one |
| Patents | n/a | Not mentioned | Contributors grant a patent license; it ends for anyone who sues over patents |
| Good fit when | The team may continue it as a product or with KBU, or hasn't agreed yet | The goal is a portfolio piece others may learn from and reuse, with the least friction | Same as MIT, but the team wants explicit patent terms (more common for company-backed projects) |

Practical note: once code is released under MIT or Apache, copies made under that license stay usable even if the
team later changes its mind. All six members should agree, because each owns the parts they wrote.

## 8. Progress log

- 13 Dec: preserved the winning version, mapped the code, ran the gates in section 3, audited, created the assets, rewrote the docs.
