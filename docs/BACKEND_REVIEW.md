# Backend review package

For the team's backend developer. Everything here is in `supabase/migrations/` (apply in filename order).

| File | Contents |
|---|---|
| `20261211000001_core_schema.sql` | Enums, 19 tables, guard triggers, helper predicates |
| `20261211000002_rls_and_functions.sql` | RLS policies, SECURITY DEFINER RPCs, storage buckets + policies, realtime publication, function grants |
| `20261211000003_privacy_hardening.sql` | Restricts `people_cards`; stops `is_demo` coming from sign-up metadata |
| `../seed.sql` | Synthetic demo data (local/testing). Demo passwords are random until `npm run demo:credentials` |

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
| profiles | all | — (trigger) | own (guard keeps id/is_demo) | — | |
| private_identity | own | — (trigger) | own | — | `mod_reveal_student_id` (audited) |
| user_roles | own / moderators | — | — | — | DB admin only |
| comfort_prefs | own | — (trigger) | own | — | |
| clubs | all | — | — | — | DB admin |
| organizers | all | own (verified forced false) | own (verified fields locked) | — | `mod_set_organizer_verified`, `request_organizer_verification` |
| activities | not hidden, or own, or moderator | own (guard: future start, 5/24h, counters/approval/hidden reset) | own (guard: privileged columns locked, capacity ≥ approved) | — | `cancel_activity`, `mod_*` |
| activity_join_requests | requester, organizer, moderator | — | — | — | `request_to_join`, `respond_join_request`, `leave_activity`, `remove_participant` |
| participations | self, fellow members, moderator | — | — | — | same as above |
| buddy_requests | sender/recipient | — | — | — | `send_buddy_request`, `respond_buddy_request`, `cancel_buddy_request` |
| buddy_matches | either party | — | — | — | same; `remove_buddy` |
| chat_groups / chat_members | members | — | — | — | created by `after_activity_insert`, approval, removal |
| messages | members (hidden only to moderators) | member, as self, no attachment flag, rate-limited 30/min, not cancelled | — | — | `send_attachment`, `mod_hide_message` |
| message_attachments | members | — | — | — | `send_attachment` (verifies object exists, path = group/sender) |
| notifications | own | — | — | — | `_notify` (internal), `mark_notifications_read` |
| reports | reporter / moderators | own (10/24h, status forced open) | — | — | `mod_resolve_report` |
| blocks | blocker | own | — | own | trigger ends pending requests + match |
| moderation_audit | moderators | — | — | — | every `mod_*` RPC |

Storage: `avatars`, `covers` public-read, write only under `<uid>/…`, images ≤ 3/5 MB.
`chat-attachments` **private**; read/upload only for `is_chat_member(<group>)`, upload path must be `<group>/<uid>/…`;
allowed types JPEG/PNG/WebP/GIF/PDF/MP4/WebM ≤ 20 MB; app uses 1-hour signed URLs.

## Invariants worth attacking

1. **Capacity**: `respond_join_request` locks the activity row (`FOR UPDATE`) before checking `approved_count < capacity`.
   Tested with 5 concurrent approvals on capacity 2 → exactly 2.
2. **Privileged columns**: `guard_activity` / `guard_organizer` / `guard_profile` use `is_api_caller()` (`current_user in (authenticated, anon)`). SECURITY DEFINER functions run as owner and pass.
3. **Chat access == approved participation**: membership rows are only created on approval/organizer insert and deleted in `_remove_member`.
4. **Student IDs** never leave `private_identity` except through `mod_reveal_student_id` (moderator + reason ≥ 5 chars + audit row).
5. **Buddy cards** show only *intersections* with the caller's own prefs, and only for discoverable/connected/opted-in people.
6. **Function surface**: `revoke execute … from public, anon`; internal helpers (`_notify`, `_remove_member`, `_people_cards`, `handle_new_user`) revoked from `authenticated` too.

## Known limitations / decisions for you to confirm

- `member_type` (student/teacher/staff) is self-declared until KBU SSO exists. Nothing privileged depends on it.
- A discoverable user can, by editing their own preferences repeatedly, probe which interests another discoverable user has. Accepted: discoverable means opting into matching; the reveal is limited to overlap categories, never MBTI/zodiac unless shared.
- Public avatar/cover buckets: URLs are unguessable UUID paths but not access-controlled.
- Rate limits are per-user counters in SQL, not IP-based; Supabase Auth's own limits cover sign-up abuse.
- `messages` and `notifications` are in the `supabase_realtime` publication; Realtime applies RLS for `postgres_changes`.
- No hard deletes of users/activities are exposed to clients. Account deletion is not implemented in the UI (P2).
- Dates are `timestamptz`; seed anchors demo times to Asia/Bangkok.

## Evidence

`docs/TEST_REPORT.md` — 23 DB integration checks, 26 browser checks, unit tests, axe results.
