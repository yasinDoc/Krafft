# Krafft — Production Readiness Brief

_Written 2026-12-05 as a one-shot handoff. Read all of it before changing anything._

**Bottom line:** the code is in good shape and the site is deployed, but Krafft is **not ready for real customers**. Three things stand in the way:

1. **The money flow has never run on the live database.** There are 0 orders, so checkout, fulfilment, payout and SSLCommerz are all unexercised in production.
2. **Real users probably can't sign up.** Supabase's built-in email has tight limits; custom SMTP is needed.
3. **Four logic flaws in money and security code** (section 3, P0/P1), confirmed by reading the code.

Everything below is ordered by what blocks launch first.

---

## Status — 2026-12-05 (branch `production-readiness`)

Every item in section 3 that can be fixed in code **is done**, with tests (127 unit and database tests, plus signed-in browser flows on a local Supabase in CI). What's left needs the owner's accounts, money or decisions (section 4).

| Item | Status | Where |
|---|---|---|
| P0-1 Live money flow | ⏳ Owner: place the live COD test order (also automated end to end in CI against a local stack) | `e2e/flows.spec.ts` |
| P0-2 SSLCommerz untested | ✅ 20 unit tests: forged success, replayed IPN, wrong transaction/currency, amount mismatch, late fail, expired order. Live sandbox run ⏳ owner | `tests/unit/payments.test.ts` |
| P0-3 Auth email limits | ⏳ Owner: custom SMTP + templates + auth URLs in Supabase | — |
| P0-4 COD stock hoarding | ✅ Per-buyer lock; ≤ 3 open COD orders; ≤ 10 orders/hour | migration `20261205000000` |
| P0-5 Refunds forgotten | ✅ `refund_due_at` → admin "Needs refund" → **Mark refunded** with SSLCommerz reference; buyer sees refund progress | migration `20261205000000`, `/admin/orders?filter=refund` |
| P1-1 Image rule bypass | ✅ Enforced by DB trigger (own cloud + own folder); cloud name set in production | migration `20261205010000` |
| P1-2 Delivery fee | ✅ Creator keeps each parcel's fee (`order_items.shipping_share`) | migration `20261205000000` |
| P1-3 COD money flow | ✅ Courier pays the creator; creator owes the COD commission; balances net out; admin records collections. Documented in `/seller-terms` | `/creator/earnings`, `/admin/payouts` |
| P1-4 Preview uses prod DB | ⏳ Owner: staging Supabase project + Vercel Preview env | — |
| P1-5 No alerting | ✅ `ALERT_WEBHOOK_URL` (Slack/Discord) for server errors and payment problems, rate-limited | `src/lib/alerts.ts` |
| P1-6 No signed-in e2e | ✅ Buyer COD checkout → creator ships/delivers → review → receipt → admin collection → audit log | CI job `e2e-flows` |
| P1-7 Backups | ✅ Daily encrypted (gpg AES-256) dump workflow. Owner: add `SUPABASE_DB_URL` + `BACKUP_PASSPHRASE` secrets; Pro + PITR recommended | `.github/workflows/backup.yml` |
| P2-1 Launch config | ⏳ Owner (support contact, Resend, SSLCommerz live, cron secret) | `/api/health` |
| P2-2 Bangla | ✅ বাংলা / English switch for header, footer, home, listings, product page, cart and checkout (Noto Sans Bengali, `<html lang>`). ⏳ Owner: native-speaker review of `src/lib/i18n/messages.ts` before launch | `src/lib/i18n/` |
| P2-3 SMS | ✅ Optional BulkSMSBD order-confirmed / shipped texts (`SMS_API_KEY`, `SMS_SENDER_ID`) | `src/lib/sms.ts` |
| P2-4 Audit log | ✅ Trigger-written, read-only, `/admin/activity` | migration `20261205020000` |
| P2-5 Account deletion | ✅ Self-service on `/account`: cancels unshipped orders, closes the shop, scrubs data, soft-deletes the login | `prepare_account_deletion()` |
| P2-6 Invoices / VAT | ✅ Printable receipt at `/orders/<id>/receipt`. VAT ⏳ accountant | — |
| P2-7 Custom domain | ⏳ Owner | — |
| P2-8 Image alt text | ✅ Optional description per photo, used for alt text (falls back to the title) | migration `20261205030000` |
| P2-9 Performance | ✅ No change needed at launch scale | — |
| P2-10 Repo cleanup | ⏳ Owner: delete merged branches (`production-hardening`, `fix/vercel-deploy`) and stale team `feat/*` branches when the team agrees | — |

## 1. Context: what Krafft is and how it's built

A two-sided marketplace for handmade fashion, beauty and handcraft in Bangladesh. Buyers order, independent creators ship, and Krafft takes a commission (default 12%).

| Layer | Choice |
|---|---|
| App | Next.js 16 (App Router, Server Actions, `src/proxy.ts`), React 19, Tailwind 4, TypeScript strict |
| Data | Supabase Postgres + Auth, project `onuhpyiqiwgcvlclldib`, region `ap-southeast-1` |
| Hosting | Vercel, region `sin1`, production `https://krafft-yasindocs-projects.vercel.app` |
| Payments | SSLCommerz (bKash / Nagad / cards) + cash on delivery |
| Images | Cloudinary (signed uploads only; unsigned presets deleted) |
| Email | Resend (transactional), Supabase Auth (signup / reset) |
| Tests | Vitest (unit + DB security via PGlite), Playwright + axe (e2e); GitHub Actions CI |

### Where the logic lives
- **All money logic is in Postgres functions** in `supabase/migrations/20261203000000_init.sql`: `place_order`, `cancel_order`, `start_payment`, `confirm_payment`, `fail_payment`, `update_fulfillment`, `expire_stale_orders`, `creator_balance`. Clients **cannot** write `orders`, `order_items`, `payments` or `payouts`.
- Triggers guard privileged columns (`role`, shop `status`, `commission_rate`).
- Server actions: `src/lib/actions/*.ts`. Payments: `src/lib/payments.ts` and `src/lib/sslcommerz.ts`. Auth forms call Supabase from the **browser** on purpose (`src/app/(auth)/auth-forms.tsx`), so rate limits apply per visitor.
- Security headers and a per-request CSP nonce: `src/lib/csp.ts`, applied in `src/lib/supabase/proxy.ts`.

### Rules for whoever works on this next
- **Never edit an applied migration.** Add a new file in `supabase/migrations/` and a test in `tests/db/security.test.ts`. Migrations applied live: `20261203000000`, `…010000`, `20261204000000`, `…010000`, `…020000`.
- Pushing to the live database (`npx supabase db push --remote`) **needs the owner's explicit OK each time**. The CLI refuses agents without `--yes` for this reason.
- Secrets live only in `.env.local` (git-ignored) and in Vercel. `.env.example` must stay empty. The owner has twice pasted real keys into `.env.example` by mistake, so check it before every commit.
- Run `npm run check` (typecheck, lint, 77 tests) and `npm run build && npm run test:e2e` (37 tests) before pushing. CI runs both.
- `next` here is v16 with breaking changes; read `node_modules/next/dist/docs/` before using an unfamiliar API.

---

## 2. Verified working (don't redo)

| Area | Evidence |
|---|---|
| Schema and RLS | 66 DB tests attack it as anon, buyer, other creator and admin (`tests/db/security.test.ts`); Supabase advisors: 0 errors |
| Live sign-up → profile | 2 real users; trigger created profiles as `buyer` |
| Live shop → approval → product → signed photo upload → publish → public listing | Verified in the database and on the live site |
| Production deploy | Vercel builds; every page returns 200; `/api/health` reports `db: ok`; CSP nonce and HSTS present |
| Order expiry | `pg_cron` job `krafft-expire-unpaid-orders` active (every 5 minutes) |
| Accessibility | axe WCAG 2.1 AA passes on all public pages, desktop and mobile |

---

## 3. Gaps, by priority

### P0: blocks launch

**P0-1. The live money flow has never run.**
There are 0 orders in production. `place_order` → `update_fulfillment` → `creator_balance` → payout are tested only in PGlite, never live.
→ The owner places one COD order from account `gam***` for product "sgwg"; then ship → deliver → record a payout in `/admin/payouts`. Check the rows match the PGlite expectations: subtotal, `shipping_fee` (70 or 130 per shop), `commission_amount = round(subtotal × rate, 2)`, stock decremented.

**P0-2. SSLCommerz has never been exercised.** No store ID is configured, and `src/lib/sslcommerz.ts` and `src/lib/payments.ts` have **no unit tests**. Only the DB side of `confirm_payment` is tested.
→ Add Vitest tests that mock `fetch` for:
- `createSession`: success, gateway error, timeout
- `validatePayment`: VALID, VALIDATED, INVALID, currency mismatch
- `handlePaymentCallback`: success, IPN replayed twice (idempotent), amount mismatch, fail, cancel, unknown `tran_id`, success arriving after the order expired

Then a live sandbox run with `SSLCOMMERZ_SANDBOX=true`, with the IPN URL set to `https://<prod>/api/payments/sslcommerz/ipn` in the merchant panel.

**P0-3. Auth email will fail for real users.** Supabase's built-in SMTP is heavily rate-limited (a few emails per hour) and meant for development only.
→ Set up custom SMTP (Resend) in Supabase → Auth → SMTP. Paste `supabase/templates/*.html` into the email templates. Set Site URL to the production domain and add `<prod>/**` to Redirect URLs. **Ask the owner whether this is done; it wasn't confirmed.**

**P0-4. COD orders have no rate limit, so stock can be hoarded.**
In `place_order`, `v_recent` counts only `status = 'pending_payment'`, but COD orders start as `confirmed`. One account can place unlimited COD orders and reserve a shop's entire stock.
→ New migration: count every non-cancelled order from the buyer in the last hour (e.g. ≤ 5), and cap open (undelivered) COD orders per buyer (e.g. ≤ 3). Add tests in `tests/db`.

**P0-5. Paid orders get marked "refunded" before any refund happens, and drop off the admin's list.**
`cancel_order` (init migration, around line 681) sets `payment_status = 'refunded'` the moment a paid order is cancelled, but the refund itself is manual in SSLCommerz. The admin's "Needs refund" view (`src/app/admin/orders/page.tsx`, filter `refund`) and the dashboard alert (`src/app/admin/page.tsx`) look for `cancelled` + `paid`, so admin-cancelled paid orders **never appear there**, and their refunds get forgotten.
→ Add a `refund_pending` payment status (or a `refund_required_at` column). Cancelling a paid order sets it; an admin action "Mark refunded" (recording the SSLCommerz refund reference) sets `refunded`. Point both admin views at the pending state. Test it.

### P1: fix before or right after launch

**P1-1. The image-ownership rule is app-only and can be bypassed.**
`isOwnUpload` (`src/lib/image-ownership.ts`) runs in server actions, but RLS lets a creator `UPDATE` their own `products.images` and `creator_profiles.avatar_url` / `banner_url` **directly through PostgREST** with their session. The DB check `valid_image_urls` accepts any `res.cloudinary.com` URL from any cloud.
→ Enforce it in the database: a `BEFORE INSERT OR UPDATE` trigger requiring each URL to match `^https://res\.cloudinary\.com/<cloud>/image/upload/(v\d+/)?krafft/(products|shops)/<auth.uid()>/[^/]+$`, with `<cloud>` from a one-row `app_settings` table (seeded by migration). Skip the check for privileged roles. Test the bypass is blocked.

**P1-2. Creators are never paid the delivery fee.**
`order_items.creator_payout = subtotal − commission`. The delivery fee (`orders.shipping_fee`, charged per shop) goes to Krafft, but the creator pays the courier.
→ **Business decision first; ask the owner.** If creators keep the delivery fee: store it per shop (e.g. `order_items.shipping_share`, or a per-order-per-creator row) and include it in `creator_balance`. Update tests, `/creator/earnings` and the seller agreement.

**P1-3. The cash-on-delivery money flow is undefined.**
For COD, the courier collects the cash. Krafft never receives it, yet `creator_balance` counts COD items as money Krafft owes the creator. Payouts would then pay the creator money they already hold, and commission is never collected.
→ **Business decision; ask the owner.** Either (a) Krafft collects COD through a courier with remittance (Pathao, Steadfast and RedX all offer it) and payouts stay as they are, or (b) the creator keeps COD cash and owes Krafft the commission. Then model balance as `online_earned − commission_owed_on_cod − payouts`. Document it in `seller-terms`.

**P1-4. Preview deployments use the production database.**
Vercel Preview has the production Supabase keys, so every PR preview reads and writes real data.
→ Create a separate staging Supabase project, run the migrations there, and point Vercel's Preview environment at it.

**P1-5. No error alerting.** Errors are only logged as JSON (`src/instrumentation.ts`), and nobody is notified.
→ Add Sentry (`@sentry/nextjs`, DSN as an env var, report in `onRequestError`) or a Vercel log drain with alerts. Point an uptime monitor at `/api/health`, but expect it to return 503 until P2-1 is done.

**P1-6. Signed-in flows have no browser tests.** `e2e/` covers anonymous pages only.
→ Run Playwright against the staging project from P1-4 (or local Supabase in CI with the `supabase/setup-cli` action and Docker) with seeded users, covering: buyer COD checkout, creator ships/delivers, admin approves a shop, admin records a payout, review after delivery.

**P1-7. Backups.** Free-plan Supabase has no point-in-time recovery.
→ Before taking real orders, upgrade to Pro and enable PITR, or at minimum schedule `pg_dump` backups.

### P2: production polish

- **P2-1. Launch config.** `NEXT_PUBLIC_SUPPORT_EMAIL`, `NEXT_PUBLIC_SUPPORT_PHONE`, `RESEND_API_KEY`, SSLCommerz live keys with `SSLCOMMERZ_SANDBOX=false`, and `CRON_SECRET` in Vercel. `/api/health` returns `config: "incomplete"` until all are set; send `Authorization: Bearer $CRON_SECRET` to see which are missing.
- **P2-2. Bangla.** The UI is English only. Most Bangladeshi buyers expect Bangla. Add i18n (`next-intl` or similar) with a বাংলা toggle, starting with the storefront and checkout.
- **P2-3. SMS notifications.** Bangladeshi buyers expect an order SMS. Add an SMS provider (e.g. SSL Wireless, BulkSMSBD) for order confirmation and shipping.
- **P2-4. Admin audit log.** Shop approvals, order cancellations, product removals and payouts aren't recorded with who and when. Add an `admin_events` table written by the admin actions.
- **P2-5. Account deletion.** The privacy policy promises it; there's no flow. Add a request button that cancels open orders, then deletes the auth user via a server action using the admin client.
- **P2-6. Invoices and VAT.** No receipt PDF or VAT handling. Needed for accounting and possibly the DBID/NBR rules. Check with an accountant.
- **P2-7. Custom domain.** It's still on `*.vercel.app`. Add a domain (e.g. `krafft.com.bd`) in Vercel, then update `NEXT_PUBLIC_SITE_URL`, the Supabase auth URLs, the SSLCommerz IPN URL and the Resend sending domain.
- **P2-8. Image alt text.** Product images use the product title as alt text. Add an optional per-image description.
- **P2-9. Performance.** Every page renders dynamically (required by the CSP nonce), and `getViewer()` makes 2 queries per request. Fine at launch scale. If needed later, move the header's user menu into a client component so catalog pages can be cached.
- **P2-10. Repository cleanup.** Delete the stale remote branches (`feat/auth-payments`, `feat/buyer-storefront`, `feat/creator-dashboard`, `feat/ui-components`, `fix/vercel-deploy`, `production-hardening`). `docs/TEAM_WORKFLOW.md` still mentions Next.js 14 and the old setup; update it or archive it.

---

## 4. Not code: the owner must do these

- [ ] Place the live test COD order (P0-1)
- [ ] SSLCommerz merchant account; sandbox test, then live keys (P0-2)
- [ ] Custom SMTP, email templates and auth URLs in Supabase (P0-3)
- [ ] Decide the COD money flow and whether creators keep the delivery fee (P1-2, P1-3)
- [ ] Staging Supabase project (P1-4); Supabase Pro + PITR (P1-7)
- [ ] Lawyer review of `/terms`, `/privacy`, `/refunds`, `/seller-terms`
- [ ] Trade licence and DBID e-commerce registration
- [ ] Real support email and phone (P2-1); custom domain (P2-7)
- [ ] Onboard the first 30 creators before announcing publicly

## 5. Suggested order for the next session

1. Fix **P0-4, P0-5 and P1-1** (pure code plus new migrations, each with DB tests). Ask the owner before pushing the migrations live.
2. Write the **P0-2** payment tests.
3. Ask the owner to decide **P1-2 and P1-3**, then implement.
4. Stand up staging (**P1-4**) and signed-in e2e (**P1-6**).
5. Owner tasks in section 4, then run the live COD order (**P0-1**) and an SSLCommerz sandbox payment end to end.
