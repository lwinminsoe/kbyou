# Backend review package

For the team's backend developer. Everything here is in `supabase/migrations/` (apply in filename order).

| File | Contents |
|---|---|
| `20261211000001_core_schema.sql` | Enums, 19 tables, guard triggers, helper predicates |
| `20261211000002_rls_and_functions.sql` | RLS policies, SECURITY DEFINER RPCs, storage buckets + policies, realtime publication, function grants |
| `20261211000003_privacy_hardening.sql` | Restricts `people_cards`; stops `is_demo` coming from sign-up metadata |
| `20261211000005_hidden_attachments.sql` | `can_read_attachment`: members lose access to a hidden message's attachment row and storage object; moderators keep it for evidence |
| `20261211000004_review_corrections.sql` | Independent-review fixes: club authorization, preference caps + rate limit + minimal cards, consent-scoped "go together", teacher/staff identity verification, function allowlist, date rules on update |
| `../seed.sql` | Synthetic demo data (local/testing). Seeded demo passwords are random and unusable; `npm run demo:credentials` sets a unique strong password per account (plaintext only in git-ignored `demo-credentials.local.md`; bcrypt hashes in `supabase/demo-passwords.local.sql` for the hosted SQL editor) |

How to run locally: `npx supabase start …` → `npx supabase db reset` → `npm run demo:credentials` → `npm run test:db`.

## Model

```
auth.users ─1:1─ profiles ─1:1─ private_identity (student_id)      ─1:1─ comfort_prefs
                    │  └─ user_roles (moderator/admin)                └─ organizers (verified badge)
                    ├── activities ─1:1─ chat_groups ─< chat_members
                    │       ├─< activity_join_requests (pending/approved/rejected/withdrawn/removed)
                    │       └─< participations (organizer + approved participants)
                    ├── buddy_requests / buddy_matches (user_a < user_b)
                    ├── messages ─< message_attachments  (storage: chat-attachments/<group>/<sender>/…)
                    └── notifications, reports, blocks, moderation_audit
```

## Access matrix (authenticated role; `anon` has no table privileges)

| Table | SELECT | INSERT | UPDATE | DELETE | Writes otherwise via |
|---|---|---|---|---|---|
| profiles | all |, (trigger) | own (guard keeps id/is_demo) | n/a | |
| private_identity | own |, (trigger) | own | n/a | `mod_reveal_student_id` (audited) |
| user_roles | own / moderators | n/a | n/a | n/a | DB admin only |
| comfort_prefs | own |, (trigger) | own | n/a | |
| clubs | all | n/a | n/a | n/a | DB admin |
| organizers | all | own (verified forced false) | own (verified fields locked) | n/a | `mod_set_organizer_verified`, `request_organizer_verification` |
| activities | not hidden, or own, or moderator | own (guard: future start, 5/24h, counters/approval/hidden reset) | own (guard: privileged columns locked, capacity ≥ approved) | n/a | `cancel_activity`, `mod_*` |
| activity_join_requests | requester, organizer, moderator | n/a | n/a | n/a | `request_to_join`, `respond_join_request`, `leave_activity`, `remove_participant` |
| participations | self, fellow members, moderator | n/a | n/a | n/a | same as above |
| buddy_requests | sender/recipient | n/a | n/a | n/a | `send_buddy_request`, `respond_buddy_request`, `cancel_buddy_request` |
| buddy_matches | either party | n/a | n/a | n/a | same; `remove_buddy` |
| chat_groups / chat_members | members | n/a | n/a | n/a | created by `after_activity_insert`, approval, removal |
| messages | members (hidden only to moderators) | member, as self, no attachment flag, rate-limited 30/min, not cancelled | n/a | n/a | `send_attachment`, `mod_hide_message` |
| message_attachments | members | n/a | n/a | n/a | `send_attachment` (verifies object exists, path = group/sender) |
| notifications | own | n/a | n/a | n/a | `_notify` (internal), `mark_notifications_read` |
| reports | reporter / moderators | own (10/24h, status forced open) | n/a | n/a | `mod_resolve_report` |
| blocks | blocker | own | n/a | own | trigger ends pending requests + match |
| moderation_audit | moderators | n/a | n/a | n/a | every `mod_*` RPC |

Storage: `avatars` and `covers` are **public buckets**: anyone who has an object URL can download it, **without signing in**. The app only shows them to signed-in users, but the files themselves are not access-controlled. Object paths are `<uploader uid>/<random uuid>.<ext>`, so a URL reveals the uploader's user id (not their name or student ID). Writes are limited to the uploader's own folder; JPEG/PNG/WebP ≤ 3 MB (avatars) / 5 MB (covers). Don't upload anything you would not put on a public notice board.
`chat-attachments` **private**; read only through `can_read_attachment(path)` (member of the group AND message not hidden, or a moderator **only when that message has been reported**: migration 6; moderators cannot browse private chat files otherwise). A message can be reported only by a member of that chat; upload only for chat members under `<group>/<uid>/…`;
allowed types JPEG/PNG/WebP/GIF/PDF/MP4/WebM ≤ 20 MB. The app requests **5-minute** signed URLs on each render. Limitation: a signed URL already issued cannot be revoked, so after a message is hidden or a member is removed, a link they already hold keeps working for at most 5 minutes.

## Invariants worth attacking

1. **Capacity**: `respond_join_request` locks the activity row (`FOR UPDATE`) before checking `approved_count < capacity`.
   Tested with 5 concurrent approvals on capacity 2 → exactly 2.
2. **Privileged columns**: `guard_activity` / `guard_organizer` / `guard_profile` use `is_api_caller()` (`current_user in (authenticated, anon)`). SECURITY DEFINER functions run as owner and pass.
3. **Chat access == approved participation**: membership rows are only created on approval/organizer insert and deleted in `_remove_member`.
4. **Student IDs** never leave `private_identity` except through `mod_reveal_student_id` (moderator + reason ≥ 5 chars + audit row).
5. **Buddy cards** are minimal: at most 2 shared interests, 1 shared language, 1 shared time slot, `score` always null (ranking happens server-side). Shown only for discoverable people, existing connections, pending requests, or people who opted into "go together" **on an activity the caller is also in**.
7. **Preference privacy**: max 5 interests and 4 languages per user (CHECK), and preference edits are limited to 10/day (`guard_prefs`), so nobody can select everything or edit repeatedly to read off someone else's full preferences.
8. **Club identity**: `club_id` can only be set by that club's verified organizer (`organizers.club_id` + `verified`) or a moderator (`can_use_club`, enforced in `guard_activity` on insert and on change). Organizers cannot assign their own club; moderators do via `mod_set_organizer_verified(p_club)`.
9. **Institutional identity**: `profiles.identity_verified` is moderator-only (`mod_set_identity_verified`); changing `member_type` resets it. The UI labels unverified teacher/staff as "(unverified)".
10. **Function allowlist**: `revoke execute on all functions … from public, anon, authenticated`, then grant only app RPCs and the `auth.uid()`-scoped RLS predicates. `has_role`, `is_blocked_between`, `_require_*`, `_shares_buddy_activity` and all trigger functions are not callable from the API.
6. **Function surface**: `revoke execute … from public, anon`; internal helpers (`_notify`, `_remove_member`, `_people_cards`, `handle_new_user`) revoked from `authenticated` too.

## Known limitations / decisions for you to confirm

- `member_type` (student/teacher/staff) is self-declared until KBU SSO exists. Nothing privileged depends on it.
- Residual preference inference: within the daily edit limit, a determined discoverable user can still learn up to two of another discoverable user's interests per day. Accepted for opt-in matching; MBTI/zodiac are never revealed unless shared and never used for ranking.
- Public avatar/cover buckets (see Storage above). Moving them to private buckets with signed URLs is a later option if the team wants profile photos hidden from non-members.
- Rate limits are per-user counters in SQL, not IP-based; Supabase Auth's own limits cover sign-up abuse.
- `messages` and `notifications` are in the `supabase_realtime` publication; Realtime applies RLS for `postgres_changes`.
- No hard deletes of users/activities are exposed to clients. Account deletion is not implemented in the UI (P2).
- Dates are `timestamptz`; seed anchors demo times to Asia/Bangkok.

## Evidence

`docs/TEST_REPORT.md`: current results (DB integration incl. one regression test per review finding, browser suites, unit, axe).
