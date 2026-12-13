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
| Agent setup | `CLAUDE.md` (project rules). No "Ponytail" skill is installed, so the simplicity principles were applied as written in the brief. |

## 2. Architecture (verified from the repository)

| Layer | What is used | Where |
|---|---|---|
| Language | TypeScript 7 (app), SQL (PL/pgSQL), Node scripts | `src/`, `supabase/migrations/`, `scripts/` |
| UI | React 19, React Router 8, Tailwind CSS 4, Motion 15, Lucide icons | `src/pages`, `src/components`, `src/index.css` |
| State | React state and context only (`AuthProvider`, `I18nProvider`, toast); a small `useAsync` loader | `src/lib/auth.tsx`, `src/lib/i18n.tsx`, `src/lib/hooks.ts` |
| Data access | `@supabase/supabase-js` straight from the browser. Reads go through Row Level Security; every sensitive write is a SECURITY DEFINER function (RPC). | `src/lib/supabase.ts`, migrations 1 to 6 |
| Backend | Supabase: Postgres, Auth (email + password), Storage (2 public buckets, 1 private), Realtime (`messages`, `notifications`) | `supabase/` |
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

| Gate | Result |
|---|---|
| `npm run build` (type-check + production build) | **Pass.** One warning: main chunk 650 kB (200 kB gzip). |
| `npm test` (Vitest) | **7/7 pass** |
| `npm run lint` (Oxlint) | **0 errors, 18 warnings** (see P3-1) |
| `npm audit` (all and production only) | **0 vulnerabilities** |
| `npm run test:db`, Playwright suites | **Not run.** Docker Desktop would not start on this machine (its engine exits during start-up), so the local Supabase stack was unavailable. Last full run: `final-candidate-1`, see TEST_REPORT.md. No result below is claimed from these suites. |
| Live site checks | Read-only database queries on the hosted project (accounts, activities). No writes. |

## 4. Findings

Severity: P0 critical, P1 high, P2 medium, P3 low. No P0 or P1 was found in this pass. The pre-hackathon reviews
(BACKEND_REVIEW.md, TEST_REPORT.md) already closed the earlier P0 and P1 findings, each with a regression test.

| ID | Area | Finding | Impact | Recommended fix | Status |
|---|---|---|---|---|---|
| P2-1 | Auth (live config) | Email confirmation is **off** on the hosted project (turned off on 12 Dec because the free Supabase mailer hit "email rate limit exceeded" during judging). Anyone can register any address, including someone else's. | A person can make an account in another person's email address. Data access is unchanged: RLS still limits each account to its own rows. | Add free custom SMTP (for example a free-tier transactional mail service), turn confirmation back on, and restrict sign-up to KBU email domains. | Open. Needs the team lead (account settings). |
| P2-2 | Product | No password reset. | A user who forgets their password is locked out. | Supabase `resetPasswordForEmail` plus an "update password" screen. Depends on P2-1 (mail must work). | Planned |
| P2-3 | Chat | A message hidden by a moderator stays on screen for members who already have the chat open, until they reload. Root cause: `ChatRoom.tsx` listens to `INSERT` only, and Realtime (correctly) does not send a row the member can no longer read. | The hidden text stays visible to people already looking at it. Nothing new leaks: reloads and new viewers never receive it. | Re-fetch the message list on focus and on a slow timer, or broadcast a "message hidden" event from `mod_hide_message`. | Open. Not changed blind: the fix needs the live-chat Playwright suite, which could not run today. |
| P2-4 | Live data | Test activities with placeholder names ("fakkk", "blah", "KEEE", "gym", "coffee", "Social") were created on the live site during the event. | Looks unfinished to visitors. | Each owner cancels theirs in the app (Activity → Cancel). | Open. Live data; not changed without the owners. |
| P2-5 | Docs | STATUS.md and the deployment guide still said sign-ups were closed and confirmation on. | Wrong instructions. | Updated. | **Fixed** (this branch) |
| P3-1 | Code quality | 18 Oxlint warnings: 7 `only-export-components` (fast-refresh hint only), 4 `no-empty-pattern` in `e2e/flows.spec.ts` (Playwright requires `({}, testInfo)`, so this is a false positive), 3 `set-state-in-effect`, 2 `purity` (`Date` in render for defaults), 1 `immutability` (`lastDay` in the chat list), 1 `use-memo` (intentional deps pass-through in `useAsync`). | None seen by users. | Leave until the related code is touched, then fix with tests running. | Accepted |
| P3-2 | Performance | One 650 kB entry chunk (React, Motion, supabase-js). Pages are already split. | Slower first load on weak phones. Not measured on devices. | Measure first, then consider a vendor split or lazy Motion features. | Accepted, documented |
| P3-3 | Storage | Avatars and covers are public buckets (known, see BACKEND_REVIEW.md). | Anyone with a file URL can download it. | Private buckets with signed URLs if the team wants photos hidden. | Accepted earlier |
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

No application code changed in this pass. The only code-level fix candidate (P2-3) needs a test run that wasn't
possible today, so it's documented, not guessed.

## 6. Needs a person

1. **Push** the `post-hackathon` branch and tag (public repository).
2. **Team details** for the README and TEAM_CONTRIBUTIONS.md: names, roles, contributions, GitHub and LinkedIn of all six members.
3. **License** choice (P3-4).
4. **Auth**: custom SMTP + confirmation back on (P2-1).
5. **Live clean-up** of placeholder activities (P2-4).
6. **GitHub settings** (owner only): description, topics, social preview upload, collaborator invites. Suggested values are in TEAM_CONTRIBUTIONS.md.
7. **Docker**: get Docker Desktop running, then `npm run release:check` to re-verify the full suite.

## 7. Progress log

- 13 Dec: preserved the winning version, mapped the code, ran the gates in section 3, audited, created the assets, rewrote the docs.
