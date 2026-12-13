# Security policy

KBYOU is a student project. If you find a security or privacy problem, please tell us privately first.

## How to report

Use GitHub's private reporting: the repository's **Security** tab → **Report a vulnerability**.
If that isn't available, open an issue that only says you have a security report (no details), and the team will
contact you.

Please include what you found, the steps to reproduce it, and what someone could do with it.

## Please don't

- Test against other people's accounts or data. Use your own account or a local copy (see the README).
- Run load tests, spam or anything that could take the live site down.
- Share the problem publicly before it's fixed.

## What's in scope

The app at https://kbyou.vercel.app and the code in this repository, especially Row Level Security, the database
functions in `supabase/migrations/`, file access in Storage, and anything that could expose student IDs or private chats.

## Known limitations

- Email confirmation is off on the live site, so an account can be created with an address the person doesn't own.
  It goes back on once a custom email sender is set up ([plan](docs/EMAIL_CONFIRMATION_PLAN.md)). Data access is
  unaffected: each account still sees only what Row Level Security allows.
- Profile photos and activity covers are in public storage buckets: anyone with a file's address can open it. Chat
  files are private and served through links that expire after 5 minutes.
- No account deletion yet.

The pre-hackathon security review is kept in [docs/history/BACKEND_REVIEW.md](docs/history/BACKEND_REVIEW.md).
