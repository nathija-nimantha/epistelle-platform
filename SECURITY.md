# Security Policy

## Reporting a vulnerability

Please **do not** open a public issue for security problems. Instead, use
GitHub's private vulnerability reporting ("Security" tab → "Report a
vulnerability") on this repository. We aim to respond within a few days.

## Security model (summary)

- The site is a static export; the browser talks to Supabase with the public
  anon key. **All authorization is enforced in Postgres** via Row Level
  Security and column-level grants (`supabase/migrations`).
- Users cannot grant themselves Premium; only the Stripe webhook (service role)
  can change `profiles.is_premium`.
- The free-plan post quota and contact-form rate limits are enforced by
  database triggers.
- User-generated HTML is sanitised with DOMPurify (strict allow-list) before
  rendering, and a Content-Security-Policy restricts scripts and network
  destinations.
- E-mail addresses are never exposed to other users.
- Never commit `.env*` files or the Supabase service-role key.
