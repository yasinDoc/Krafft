# Security policy

## Reporting a vulnerability

Please **do not** open a public GitHub issue for security problems. Email **support@krafft.com.bd** with "SECURITY" in the subject, steps to reproduce, and the impact you expect. We aim to acknowledge reports within 2 working days and to fix critical issues within 7 days.

## How Krafft is protected

- **Money logic lives in the database.** Orders, payments, payouts and stock are written only by Postgres functions that re-check permissions and compute prices themselves. Clients cannot write those tables (`tests/db/security.test.ts`).
- **Row Level Security** on every table; privileged fields (roles, shop approval, commission) are trigger-protected.
- **Payments** are confirmed only after server-side validation with SSLCommerz; callbacks are idempotent and amount-checked.
- **Content Security Policy** with a per-request nonce (`src/lib/csp.ts`), plus HSTS, `X-Frame-Options: DENY`, `nosniff` and a strict referrer policy.
- **Uploads** are signed server-side and scoped to the uploader's folder; the database accepts only Cloudinary URLs.
- **Secrets** (service role key, payment and email credentials) are server-only and validated at startup (`src/lib/env.ts`).
- **Dependencies** are audited in CI (`npm audit --audit-level=high`) and kept current by Dependabot.

## Supabase advisor status

`npx supabase db advisors --remote` reports no errors. The remaining warnings are intentional:

- `place_order`, `cancel_order`, `update_fulfillment`, `get_creator_order_items`, `creator_balance` and `admin_creator_balances` are the app's API. They run with elevated rights on purpose, because clients have no direct write access to money tables, and each one checks `auth.uid()` or `is_admin()` itself (covered by `tests/db/security.test.ts`).
- `is_admin` and `has_delivered_purchase` are used inside RLS policies, so the querying roles must be able to execute them. They only reveal facts about the caller.
