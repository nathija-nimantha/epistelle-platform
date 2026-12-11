# Epistelle

A quiet, beautiful place to write, publish and share long-form posts.
Built with **Next.js 16** (static export), **Supabase** and **Tailwind CSS 4**, and hosted on **GitHub Pages**.

**Live:** https://nathija-nimantha.github.io/epistelle-platform/

## Features

- **Writing:** a calm rich-text editor (Tiptap) with headings, quotes, lists, code and links, plus word count and reading time.
- **Public or private** per post, and you can switch at any time.
- **Explore:** browse and search public posts without an account.
- **Dashboard:** stats, filters, search, quick publish/unpublish and delete with confirmation.
- **Accounts:** e-mail/password sign-up with confirmation, password reset, profile (pen name and bio), change password, and **delete your account**.
- **Plans:** Free (5 posts) and Premium (unlimited). Premium is granted by a Stripe webhook.
- Light, dark and system themes, responsive layout, and accessible UI (keyboard focus, skip link, ARIA).

## Architecture

```
GitHub Pages (static HTML/JS)  ──►  Supabase (Auth + Postgres + RLS)
                                          ▲
                Stripe Payment Link ──► Edge Function: stripe-webhook
```

GitHub Pages only serves static files, so the app is a fully static Next.js export. All data access happens in the browser with the public anon key. Security comes from the database, not the frontend:

| Concern | Enforcement |
| --- | --- |
| Who can read or write posts | Row Level Security policies |
| Which columns clients may write | Column-level `GRANT`s (e.g. clients can't set `is_premium`, `author_id` or timestamps) |
| Free-plan limit of 5 posts | `enforce_post_quota` trigger |
| Contact-form spam | Trigger-based rate limit, honeypot field, length checks |
| Stored XSS in posts | DOMPurify allow-list on render, plus a Content-Security-Policy |
| Open redirects | `safeNextPath()` only allows same-site relative paths |
| Privacy | E-mails stay in `auth.users` and are never shown to other users |

## Project structure

```
app/                     Routes (all static): /, /explore, /post?id=, /write, /dashboard,
                         /settings, /upgrade, /billing, /about, /contact, auth pages
components/              UI primitives (components/ui) and app components
lib/                     Supabase client, auth context, sanitiser, utils, types
supabase/migrations/     Database schema, RLS, grants and triggers
supabase/functions/      stripe-webhook Edge Function
scripts/                 verify-security.mjs (database security smoke test)
.github/workflows/       CI and GitHub Pages deployment
```

## Local development

Requirements: Node 20.9+ (22 recommended, see `.nvmrc`).

```bash
npm install
cp .env.example .env.local   # fill in your Supabase URL + anon key
npm run dev                  # http://localhost:3000
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Static export to `out/` |
| `npm start` | Serve `out/` locally |
| `npm run lint` / `npm run typecheck` | Quality checks |
| `npm run check` | Lint, typecheck and build |
| `npm run verify:security` | Run the RLS, grant and trigger smoke tests against a Supabase project |

## Supabase setup

```bash
supabase login
supabase link --project-ref <your-project-ref>
supabase db push --remote   # applies supabase/migrations
supabase config push        # applies auth settings from supabase/config.jsonc
```

`supabase/config.jsonc` (Supabase CLI v3) sets the site URL and redirect allow-list (GitHub Pages and localhost), requires e-mail confirmation, enforces strong passwords (8+ characters with upper, lower and a digit), and requires recent login to change a password.

Verify the database security rules against a project at any time (creates and deletes two temporary users):

```bash
SUPABASE_URL=... SUPABASE_PUBLISHABLE_KEY=... SUPABASE_SECRET_KEY=... npm run verify:security
```

> Supabase's built-in e-mail sender is heavily rate-limited and meant for testing. For real users, configure custom SMTP under **Authentication → Emails**.

### Payments (optional)

1. Create a Stripe **Payment Link** (e.g. $4.99/month) and set `NEXT_PUBLIC_STRIPE_PAYMENT_LINK`.
2. Deploy the webhook and set its secrets:
   ```bash
   supabase functions deploy stripe-webhook
   supabase secrets set STRIPE_SECRET_KEY=sk_... STRIPE_WEBHOOK_SECRET=whsec_...
   ```
3. In Stripe, add the webhook endpoint `https://<project-ref>.supabase.co/functions/v1/stripe-webhook` for `checkout.session.completed`, `checkout.session.async_payment_succeeded` and `customer.subscription.deleted`.

The Upgrade page passes `client_reference_id=<user id>` to Stripe, and the webhook uses it to mark that user as Premium.

## Deployment (GitHub Pages)

Every push to `main` runs `.github/workflows/deploy.yml`, which lints, typechecks, builds and publishes `out/` to Pages. One-time setup:

1. **Settings → Pages → Source:** GitHub Actions.
2. **Settings → Secrets and variables → Actions → Variables:** add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and optionally `NEXT_PUBLIC_STRIPE_PAYMENT_LINK`.

The base path (`/epistelle-platform`) and site URL are injected automatically.

## Security

See [SECURITY.md](SECURITY.md).
