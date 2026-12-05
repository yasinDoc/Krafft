# Krafft.

A curated marketplace for independent fashion, beauty and handcraft creators in Bangladesh.

**Stack:** Next.js 16 (App Router, Server Actions) · React 19 · Supabase (Postgres, Auth, RLS) · Tailwind CSS 4 · SSLCommerz (bKash, Nagad, cards) + cash on delivery · Cloudinary · Resend · Vercel

---

## What's in the box

| Area | Features |
|---|---|
| **Buyers** | Browse, search (Postgres full-text), category filters, product pages with reviews and JSON-LD, shop pages, persistent cart with live price and stock re-check, checkout with SSLCommerz or COD, order tracking per item, cancel unpaid orders, verified-purchase reviews |
| **Creators** | Onboarding, shop profile with avatar/banner, product CRUD with signed Cloudinary uploads, drafts/active/paused, order fulfilment (courier + tracking), earnings and balance, private payout details |
| **Admin** | Approve/reject/suspend shops, per-shop commission, moderate products, cancel/refund orders, mark deliveries, record payouts against balances, 30-day GMV and commission |
| **Platform** | Auth (email + password, confirmation, reset), route protection, nonce-based CSP + security headers, cached catalog reads with tag invalidation, sitemap, robots, OG image, health check, cron to expire unpaid orders, transactional emails, structured error logging |

## Security model (read this before touching the database)

> **Auth runs in the browser on purpose.** Sign-in, sign-up and password reset call Supabase Auth from the visitor's browser (`src/app/(auth)/auth-forms.tsx`), so Supabase's per-IP rate limits apply to each visitor. Routing them through server actions would make every request come from the server's IP and lock everyone out at once under load.

All money logic lives in **Postgres functions**, not in the browser or even in Next.js:

- Clients can never insert or update `orders`, `order_items`, `payments` or `payouts` directly; table privileges are revoked.
- `place_order()` reads prices from the DB, locks product rows, checks stock, computes commission from the shop's rate, and reserves stock in one transaction.
- `confirm_payment()` is only callable by the service role, after the server has **re-validated the payment with SSLCommerz's Validation API**. It's idempotent and checks the amount.
- Triggers stop users from changing their own `role`, a shop's `status` or `commission_rate`, or reviving admin-archived products.
- Payout account numbers live in a separate table only the owner and admins can read.
- Reviews require a delivered purchase.

`tests/db/security.test.ts` runs the **real migration** in PGlite (Postgres in WebAssembly) and attempts each attack as a normal user. It runs in CI on every PR.

Browser-side: every page gets a fresh CSP nonce from `src/proxy.ts`, so injected scripts can't run. The Playwright suite in `e2e/` checks the nonce, hydration, auth redirects, open-redirect protection and WCAG 2.1 AA (axe) on desktop and mobile. See [SECURITY.md](SECURITY.md).

## Project structure

```
src/
  app/
    (shop)/          storefront: home, products, shop/[username], cart, checkout, orders, account, sell, legal
    (auth)/          login, signup, forgot/reset password
    auth/confirm/    email-link landing (token_hash + PKCE)
    creator/         onboarding + (dashboard): overview, products, orders, earnings, settings
    admin/           overview, creators, orders, products, payouts
    api/             payments/sslcommerz/[result], cron/expire-orders, health
  components/        ui/, layout/, products/, cart/, creator/
  lib/
    actions/         server actions (auth, orders, creator, admin, account)
    queries/         server-side reads
    supabase/        browser, server, admin (service role), proxy session refresh
    auth.ts env.ts validation.ts pricing.ts payments.ts sslcommerz.ts email.ts cloudinary.ts
  proxy.ts           session refresh + redirects for protected areas
supabase/
  migrations/        schema, RLS, functions (source of truth)
  seed.sql           local demo data
  templates/         auth email templates
tests/
  db/                RLS / business-logic tests against the real migration
  unit/              validation, pricing (incl. TS↔SQL sync check), redirects, errors
```

## Local development

Requirements: Node 20.9+ and a Supabase project (hosted, or local via the [Supabase CLI](https://supabase.com/docs/guides/cli), which needs Docker).

```bash
npm install
cp .env.example .env.local      # fill in Supabase URL/keys at minimum
```

**Database: pick one.**

- Local: `npx supabase start` applies `supabase/migrations` and `seed.sql`. Demo logins are `riya@krafft.test`, `nila@krafft.test` and `admin@krafft.test` with password `krafft-dev-only`.
- Hosted: `npx supabase link --project-ref <ref>`, then `npx supabase db push --remote`.

> The old `supabase/schema.sql` is replaced by `migrations/20261203000000_init.sql`. If a dev project already has the old tables, reset it (`supabase db reset --linked`) before pushing. There's no production data to preserve yet.

```bash
npm run dev        # http://localhost:3000
npm run check      # typecheck + lint + unit/DB tests
npm run build
npx playwright install chromium && npm run test:e2e   # browser + accessibility tests (after build)
```

Without SSLCommerz keys, checkout offers cash on delivery only. Without Resend, emails are logged to the console.

### Make yourself an admin

In the Supabase SQL editor:

```sql
update public.profiles set role = 'admin' where email = 'you@example.com';
```

**Admins must use two-factor sign-in.** The first time an admin opens `/admin` they're asked to scan a QR code with an authenticator app (Google Authenticator, Authy, 1Password…); after that, every new session asks for a 6-digit code. The database enforces it too: without a two-factor session, an admin account has no admin powers.

If an admin loses their phone, remove their authenticator in the SQL editor so they can set it up again:

```sql
delete from auth.mfa_factors where user_id = (select id from auth.users where email = 'admin@example.com');
```

## Deploying to production

1. **Supabase**
   - In Project Settings → JWT Keys, **enable asymmetric JWT signing keys**. The proxy verifies sessions on every request with `getClaims()`, which is a local signature check with asymmetric keys but a network call with legacy HS256 secrets.
   - Create **separate** staging and production projects.
   - Run `supabase db push --remote` against each.
   - In Auth → URL Configuration, set the Site URL to `https://your-domain` and add `https://your-domain/**` as a redirect URL.
   - In Auth → Email Templates, paste `supabase/templates/*.html`.
   - In Auth → SMTP, set up custom SMTP (Resend) so emails don't hit Supabase's built-in rate limit.
   - Turn on Point-in-Time Recovery (Pro plan) for backups.
2. **Cloudinary.** Create API keys. Make sure no *unsigned* upload preset exists: uploads are signed server-side and scoped per user folder.
3. **SSLCommerz.** Apply for a merchant account (you'll need the trade licence, the legal pages and a live site). In the merchant panel, set the IPN URL to `https://your-domain/api/payments/sslcommerz/ipn`. Test with `SSLCOMMERZ_SANDBOX=true` first.
4. **Resend.** Verify your sending domain (SPF/DKIM) and set `EMAIL_FROM`.
5. **Vercel.** Import the repo, set every variable from `.env.example` for Production and Preview (Preview points at the staging Supabase), and deploy. The region is `sin1` (Singapore, closest to Dhaka).
6. **Cron.** Unpaid online orders expire every 5 minutes inside the database (`pg_cron`, set up by migration `20261204020000`). `vercel.json` also calls `/api/cron/expire-orders` once a day as a backup; daily is the most frequent schedule Vercel's Hobby plan allows, and anything more frequent fails the deployment.
7. **After pushing migrations:** set the Cloudinary cloud name for the database image check, in the SQL editor: `update public.app_settings set cloudinary_cloud_name = '<your cloud name>';`
8. **Alerts, SMS and backups (optional but recommended):** set `ALERT_WEBHOOK_URL` (Slack or Discord webhook) and `SMS_API_KEY` / `SMS_SENDER_ID` (BulkSMSBD) in Vercel. Add GitHub secrets `SUPABASE_DB_URL` and `BACKUP_PASSPHRASE` to enable the daily encrypted backup workflow.
9. **Monitoring.** Point an uptime checker at `/api/health`. In production it returns 503 (`config: "incomplete"`) until every launch-critical setting is set: support contact, live SSLCommerz, Resend, Cloudinary and cron secret. Send `Authorization: Bearer $CRON_SECRET` to see which ones are missing. Server errors are logged as structured JSON via `src/instrumentation.ts` and posted to `ALERT_WEBHOOK_URL` if set.

## Launch checklist

- [ ] Legal pages (`/terms`, `/privacy`, `/refunds`, `/seller-terms`) reviewed by a lawyer; `NEXT_PUBLIC_SUPPORT_EMAIL` / `NEXT_PUBLIC_SUPPORT_PHONE` set, and `/api/health` returns `ok` in production
- [ ] Trade licence and e-commerce registration (DBID) in place
- [ ] SSLCommerz live credentials; one real end-to-end payment and refund tested
- [ ] First 30 creators onboarded and approved before public launch
- [ ] Custom SMTP and email templates configured; signup + reset tested on a real inbox
- [ ] Staging and production Supabase projects separate; PITR on
- [ ] `npm audit --omit=dev` clean

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` / `start` | Production build / serve |
| `npm run typecheck` | `tsc --noEmit` (run `npx next typegen` first on a fresh clone) |
| `npm run lint` | ESLint (Next core-web-vitals + TS) |
| `npm test` | Vitest: unit + database security tests |
| `npm run test:e2e` | Playwright smoke + axe accessibility tests against `next start` (run `npm run build` first) |
| `npm run check` | Typecheck, lint, unit and DB tests |
| `npm run db:types` | Regenerate `src/types/database.ts` from a local Supabase |

Team workflow and branch conventions: [docs/TEAM_WORKFLOW.md](docs/TEAM_WORKFLOW.md) · [CONTRIBUTING.md](CONTRIBUTING.md)
