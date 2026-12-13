# Plan: turning email confirmation back on

Status (checked 13 December 2026): the live Supabase project returns `mailer_autoconfirm: true`, so new accounts are
confirmed without an email. Confirmation was switched off on judging day because Supabase's built-in sender allows
only a few emails per hour. This plan restores it with a dedicated email sender. Every step that changes the hosted
project needs the team lead's approval, and secrets are typed by the team lead only, into the provider's or Supabase's
dashboard, never into the repository, chat or `VITE_*` variables.

## What's needed first

| Need | Why | Owner |
|---|---|---|
| A domain the team controls, with DNS access | Reliable senders require SPF and DKIM records on the sending domain. `kbyou.vercel.app` can't hold those records, and sending "from" a Gmail address fails DMARC checks. | Team lead |
| An account with a transactional email provider | For example Resend, Brevo, Postmark or Amazon SES. Each offers SMTP, which Supabase Auth supports directly. Check the current free limits before choosing. | Team lead |
| v1.1.0 deployed (database migration 7, then a Vercel redeploy) | The live build can't resend a confirmation email or explain why an unconfirmed account can't sign in. v1.1.0 adds both. | Team lead approves |

## Steps

1. **Sender domain.** In the provider, add the domain (for example `mail.<your-domain>`), then add the SPF, DKIM and
   DMARC records it shows. Wait until the provider marks the domain verified.
2. **SMTP credentials.** Create SMTP credentials or an API key limited to sending. Store them in the team password
   manager.
3. **Deploy v1.1.0.** `npx supabase db push` to apply migration 7 (adds a column, updates the message-hiding
   function and adds `chat_groups` to Realtime; existing data is not changed), then redeploy the app from the `v1.1.0` tag. Verify with `node scripts/hosted-verify.mjs <ref>`.
4. **URL settings** (Authentication → URL Configuration): Site URL `https://kbyou.vercel.app`; Redirect URLs
   `https://kbyou.vercel.app/**` and `http://localhost:5173/**`. Confirmation links return to `/auth`, reset links to
   `/auth/reset`.
5. **Custom SMTP** (Authentication → Emails → SMTP settings): host, port 587 or 465, username, password, sender
   `KBYOU <no-reply@mail.your-domain>`. Then raise the email rate limit (Authentication → Rate Limits) to a value
   that fits the provider's plan.
6. **Templates.** Check the "Confirm signup" and "Reset password" templates read well in English and Thai, and that
   they use `{{ .ConfirmationURL }}`.
7. **Test before switching on.** Send a password reset to a team inbox. Check that it arrives within a minute, is not
   in spam, and that the message headers show SPF and DKIM `pass`.
8. **Switch on** (Authentication → Sign In / Providers → Email → Confirm email). Then sign up with a new team address,
   confirm through the link, and sign in. Try signing in before confirming: v1.1.0 should explain why and offer to
   resend.
9. **Update the docs.** Remove the limitation from the README, [SECURITY.md](../SECURITY.md) and the
   [deployment guide](DEPLOYMENT_GUIDE.md), and add a CHANGELOG entry.

## Accounts created while confirmation was off

Accounts that signed up between 12 December 2026 and the switch stay confirmed. Before a pilot, a moderator can review
non-demo accounts created in that window and ask the team lead to remove any that are clearly not real people. Nothing
is deleted without the team lead's approval.

## Later: KBU addresses only

Limiting sign-up to KBU email addresses needs a "before user created" Auth hook, or a database trigger, that rejects
other domains. It needs the list of official KBU student and staff email domains, and it should ship as its own
reviewed change with tests.

## Rollback

Switch **Confirm email** off again. The SMTP settings can stay; they don't affect sign-in.
