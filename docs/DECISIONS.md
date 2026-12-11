# Decisions

Concise record: what we chose, why, and what would change it. Historical context only, does not authorize actions.

| # | Decision | Why | Revisit if |
|---|---|---|---|
| D1 | Local Supabase (Docker) for development, on ports 544xx | Real Postgres/Auth/Storage/Realtime with no cloud credentials or cost; 543xx was taken on the dev machine | team lead provides a hosted Supabase project for team testing |
| D2 | Email auth + labelled demo accounts; no SSO | KBU identity-provider access not granted; directive forbids simulating Microsoft/Google SSO | KBU grants IdP (Azure AD / Google Workspace) access |
| D3 | All sensitive writes via SECURITY DEFINER RPCs; no direct insert/update policies on join/participation/buddy/notification/role tables | Prevents API writes from bypassing approval, capacity and permission rules | n/a |
| D4 | Capacity enforced by `SELECT … FOR UPDATE` on the activity row inside `respond_join_request` | Serializes concurrent approvals; proven by 5-way race test on capacity 2 | Very high write volume (unlikely at campus scale) |
| D5 | Guard triggers keyed on `current_user in (authenticated, anon)` | Clients can't set `university_approval`, `is_hidden`, `approved_count`, `verified`; definer functions still can | n/a |
| D6 | Student ID in separate `private_identity` table, owner-only RLS; moderator access via audited RPC with mandatory reason | Directive: never in public profiles/search/chat/matching; restricted, accountable moderator access | KBU policy requires a different retention/access model |
| D7 | Buddy cards expose only *overlaps* with the viewer's own prefs (not the other person's full prefs) | Explainable reasons without leaking private preferences | n/a |
| D8 | Mutual requests auto-complete a match (A→B pending + B→A ⇒ match) | Matches the "mutual acceptance" requirement with less friction | n/a |
| D9 | "Go together": opt-in `looking_for_buddy` on join requests powers activity-specific buddy matching | Directly addresses "no one to go with"; opt-in avoids exposing who requested | n/a |
| D10 | Organizer approval and university approval are separate fields and separate UI blocks | Directive: never confuse the two | n/a |
| D11 | Original generative cover art (category icon + seeded overlap composition), no stock photos | Rights-clear, distinctive, zero asset risk; uploads available for organizers with rights | Team sources rights-cleared KBU campus photography |
| D12 | Motion library only (no GSAP) | Interactions are UI-state transitions; GSAP not needed (per GSAP guidance: only for sequencing/scroll) | A scroll-driven landing narrative is added |
| D13 | Realtime for messages/notifications with 5 s polling fallback | Smooth chat; still works if the socket fails | n/a |
| D14 | Pages lazy-loaded; Explore eager | Smaller first load for the most-used screen | n/a |
| D15 | i18n: EN complete, TH for navigation, categories, statuses, notifications, key actions | P1 scope; user content is shown as written (no automatic translation, future only) | Time allows full TH coverage |

## Skills / references used
Verified installed and used: none of the named Studio skills are installed as Claude skills on this machine.
Their read-only adapted notes in the AI Product Studio knowledge folder (frontend-design, impeccable, ui-ux-pro-max,
ponytail, ai-slop-cleaner, gsap, OPERATING_PLAYBOOK, CREATIVE_MOTION) were read and applied as principles.
No Studio code was copied and Studio was not modified or launched.

## Phase 02
| # | Decision | Why | Revisit if |
|---|---|---|---|
| D16 | Per-account random demo passwords; only bcrypt hashes leave the machine (`demo-passwords.local.sql`) | team lead: no shared password; never expose credentials | n/a |
| D17 | Inline `tx(en, th)` bilingual copy | Fastest complete Thai coverage with EN/TH side by side for reviewers | Strings need external translators (move to JSON catalogs) |
| D18 | Playwright headless Chromium with fresh profile for all browser QA | team lead: isolated profile, no access to personal credentials | n/a |
| D19 | Vercel Hobby with "All Deployments" protection + one Shareable Link; no Password Protection | Free-tier only; docs verified 2026-12-11 | Team upgrades to Pro |
| D20 | `people_cards` restricted to discoverable / connected / opted-in people | Closed a preference-probing gap found in review | n/a |

## Phase 03
| # | Decision | Why | Revisit if |
|---|---|---|---|
| D21 | "Orange Hour" identity: orange as fill with ink text, `brand-deep` for orange text, condensed Bricolage for posters, half-sun device | team lead brief; contrast-checked (white on orange 3.3:1 fails, ink 5.4:1 passes) | Official KBU brand codes become available |
| D22 | No GSAP | All motion is single-state UI transitions; Motion already covers them (GSAP guideline: only for sequencing/scroll) | A scroll-driven narrative is added |
| D23 | Bundle left as is (643 kB / 197 kB gzip) | Pages already lazy-loaded; remaining main chunk is react-dom + supabase-js + motion + router, all needed on first screen. Vendor splitting would not reduce first load (Ponytail: no change without a measured benefit) | Real-device load times are poor |
| D24 | Default-deny function grants | Review P0-5; future functions are safe by default | n/a |
| D25 | Preference privacy via caps + daily edit limit + minimal cards (not removing explanations) | Keeps explainable matching while blocking full reconstruction | Residual inference (≤2 interests/day) judged too high |
| D26 | Teacher/staff shown "(unverified)" until moderator verifies | Review P0-4 without blocking sign-up | KBU SSO provides verified roles |

## Final creative pass (branch `creative-final`)
| # | Decision | Why | Revisit if |
|---|---|---|---|
| D27 | Direction: editorial campus-lifestyle structure (A) + expressive social moments (B) only in Buddies/connection | Think Twice: A scores higher on credibility, usability and Thai readability; B adds warmth where people meet | n/a |
| D28 | Real photography (Unsplash License) replaces generative covers; self-hosted as optimized WebP in `public/photos/` (superseded the original hotlinking: no third-party runtime dependency) | Brief: authentic Asian campus-life imagery, rights-cleared, fast; one approved fetch path (no scraping of internal endpoints) | Team supplies its own KBU photos |
| D29 | Three card variants (feature / grid / row) instead of one card everywhere | Reverse Thinking: identical card grids read as generated | n/a |
| D30 | Demo account panel removed from sign-in; demo access only via private credentials file | Brief; avoids exposing test accounts | n/a |
| D31 | Text over photos always sits on a dark scrim (≥ 0.72 opacity where text sits) | Axe cannot check text-on-image contrast; scrim guarantees it | n/a |

## Release candidate (final-candidate-1)
| # | Decision | Why | Revisit if |
|---|---|---|---|
| D32 | Moderators read a private chat file only when its message has been reported; only chat members can report a message | Least privilege: reports are the reason moderators need evidence; browsing private chats is not | A university policy requires broader review access |
| D33 | Explore: search and filters first, editorial picks below them, grid excludes anything already featured | Codex QA: filters were below the fold and moved when typing; duplicates read as filler | n/a |
| D34 | Tablet (768-1023 px) header uses icon-only Create/Moderation with accessible names | Moderator header overflowed at 768 px; labels return at ≥1024/1280 px | n/a |
| D35 | Release gates run each browser phase on a freshly reset local DB (`npm run release:check`) | Smoke journeys change demo data; order-dependent results are not evidence | n/a |
