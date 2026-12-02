# Krafft — Production Readiness Audit

> **Status (2026-12-03, branch `production-hardening`): every P0, P1 and P2 item below has been resolved.**
> See "Resolution" at the end. Original findings are kept below for the record.

_Audited: 2026-12-03 · Commit: `main` (last push 2026-06-15) · Auditor: Claude_

## Verdict

**Keep the repo. But the database security and the entire buyer purchase path must be rebuilt before any real user touches it.**

| Area | State |
|---|---|
| Stack (Next 15 + Supabase + Tailwind + Cloudinary) | ✅ Right choice |
| Build / typecheck | ✅ `next build` and `tsc --noEmit` pass |
| Creator side (onboarding, products CRUD, dashboard, earnings) | 🟡 Mostly real, wired to Supabase, some broken links/columns |
| Buyer side (home, product, cart, checkout, orders) | 🔴 Mostly mock data or broken queries |
| Database security (RLS) | 🔴 Exploitable — anyone can fake payouts and orders |
| Payments | 🔴 Not started |
| Dependencies | 🔴 Next.js has critical CVEs incl. RCE |

Rough estimate: **~35% of an MVP** is done. Good news: the missing 65% is well-defined.

---

## 🔴 P0 — Security (fix before *anything* goes live)

All in [supabase/schema.sql](supabase/schema.sql).

1. **Anyone can create or "complete" payouts.** `payouts_insert WITH CHECK (TRUE)` and `payouts_update USING (TRUE)` — any logged-in user (or anon key holder) can insert a payout row for themselves or mark any payout `completed`.
   → Remove both policies. Payouts are written only by server code using the service-role key (or an admin role).

2. **Anyone can insert fake order items → fake creator earnings.** `order_items_insert WITH CHECK (TRUE)` lets any client insert rows with arbitrary `creator_id`, `unit_price`, `creator_payout`. The dashboard sums these as earnings.
   → Remove. Order items created only by a server-side checkout function.

3. **Buyers can mark their own orders as paid / change totals.** `orders_insert_own` and `orders_update_own` let the buyer set `status = 'paid'` and any `total_amount` from the browser.
   → Buyers get no UPDATE. INSERT only through a `create_order` RPC / server action that prices items from the DB. Only the payment webhook sets `paid`.

4. **Creators' bKash numbers and bank accounts are public.** `creator_profiles_select_public USING (TRUE)` exposes every column, including `bkash_number` and `bank_account`, to anyone with the public anon key.
   → Move payout details to a separate `creator_payout_details` table readable only by the owner (and admin), or expose a public view without those columns.

5. **Creators can self-verify.** `creator_profiles_update_own` has no column restriction, so a creator can set `is_verified = true`. Curation is the whole moat in the business plan.
   → Revoke UPDATE on `is_verified` (column-level grant or trigger); only admins set it.

6. **Users can change their own role.** `profiles_update_own` allows `role` to be changed freely. Harmless today, a privilege-escalation hole the day you add `admin`.
   → Lock `role` the same way.

7. **Reviews without purchase.** `reviews_insert_own` only checks `buyer_id`. Anyone can review anything ("honest reviews from verified purchases" is a promise in the plan).
   → Check for a delivered `order_items` row for that product + buyer.

8. **Next.js 15.5.18 has critical advisories** (`npm audit`: 1 critical, 4 high), including unauthenticated RCE in the image optimizer and cache-poisoning bugs.
   → Upgrade to the latest patched Next.js (and fix `sharp`, `nanoid`, `postcss`, `source-map-js` via `npm audit fix`).

9. **No route protection.** No `middleware.ts`; creator pages and order pages have no auth guard. Data is protected only by RLS — which (above) is leaky.

10. **Cloudinary unsigned uploads.** The `upload_preset` is public, so anyone can upload to your Cloudinary account. Acceptable for MVP only if the preset restricts formats/size and folder; better: sign uploads server-side.

---

## 🔴 P1 — Broken features (the app doesn't actually work end-to-end)

| # | Where | Problem |
|---|---|---|
| 1 | [checkout/page.tsx](src/app/(buyer)/checkout/page.tsx) | Hard-coded `mockCartItems`, fake 5% tax, `alert("Demo purchase")`. No order created, no payment. |
| 2 | [(buyer)/page.tsx](src/app/(buyer)/page.tsx) | Home page shows 8 `mockProducts` with placeholder images, not real products. `getProducts()` exists but isn't used. |
| 3 | [CartContext.tsx](src/context/CartContext.tsx) | `CartProvider` is never mounted and `useCart` is never called. Product page has no Add-to-Cart. Cart doesn't exist in practice. |
| 4 | [orders/page.tsx:151](src/app/(buyer)/orders/page.tsx:151) | Fetches orders for `'mock-buyer-id'`. Also a server component calling a browser-session Supabase client — it can never see the user. |
| 5 | [orders/[id]/page.tsx:214](src/app/(buyer)/orders/[id]/page.tsx:214) | No auth check (TODO). Selects `shipping_name`, `shipping_email`, `order_items.price` — **none of these columns exist** (`unit_price` does). Query will error. |
| 6 | [lib/supabase.ts:196](src/lib/supabase.ts:196) `getCreatorByUsername` | Queries `profiles` for `username`, `shop_name`, `bio`, `banner_url` — those live on `creator_profiles`. **Every `/shop/[username]` page is broken.** |
| 7 | [creator/orders/page.tsx:80](src/app/(creator)/creator/orders/page.tsx:80) | Updates `orders.tracking` — column doesn't exist — and RLS doesn't let creators update orders anyway. Shipping can't be marked. |
| 8 | [creator-dashboard.ts](src/lib/creator-dashboard.ts) | Reads `products.views` and `orders.tracking` — not in schema. |
| 9 | Routing | Route groups `(creator)` don't add a URL prefix, so real routes are `/onboarding`, `/products`, `/dashboard`. But code links to `/creator/onboarding` (login, signup, Header) and `/creator/products` (after save) → **404s**. Also `/products` = creator's list while `/products/[id]` = buyer product page — confusing collision. |
| 10 | Header | Links to `/category/*` and `/deals` — pages don't exist. |
| 11 | Signup | Inserts the profile from the browser right after `signUp`. If email confirmation is on (it should be), there's no session yet → RLS rejects the insert. `emailRedirectTo` points at `/auth/confirm` and reset to `/auth/reset-password` — neither route exists. |
| 12 | [next.config.js](next.config.js) | `images.remotePatterns` only allows `via.placeholder.com`; Cloudinary URLs through `next/image` will fail. |
| 13 | Stock | Nothing decrements `stock` on purchase; overselling guaranteed. |

---

## 🟡 P2 — Code quality / maintainability

- **Two duplicate Supabase clients** ([supabase.ts](src/lib/supabase.ts) and [supabase-client.ts](src/lib/supabase-client.ts)) with copy-pasted auth functions. Replace with `@supabase/ssr` (browser client + server client with cookies) so server components and middleware see the session.
- **`as any` / `as unknown as` everywhere** around DB calls. [types/database.ts](src/types/database.ts) is hand-written and already drifted from the schema. Generate it: `supabase gen types typescript`.
- **Schema isn't managed as migrations.** One `schema.sql` file with `CREATE POLICY` (not idempotent). Use `supabase/migrations/` + the Supabase CLI.
- `TIMESTAMP` without time zone everywhere → use `timestamptz`. No `updated_at` triggers.
- No profile-creation trigger on `auth.users` (the standard Supabase pattern).
- No admin role / admin pages (creator verification, disputes, payouts).
- ~45 shadcn components in `components/ui`, most unused; Header uses `teal-400` / gray classes off-brand vs the terracotta/parchment palette.
- React 18.2 with Next 15 App Router (built for React 19).
- No tests, no CI, no lint config (`next lint` is deprecated), no error monitoring.
- Root `layout.tsx` has no fonts, metadata, Header/Footer, providers, or `<Toaster/>`.
- Root folder has 4 process docs (BRANCHES, FOUNDATION, GIT_SETUP, CONTRIBUTING); 5 stale remote branches.

---

## 🟢 What's good — keep it

- Sensible schema shape: commission and payout split per `order_items` row matches the business model.
- Creator product create/edit with Cloudinary upload and validation is real code, not mock.
- Username normalization/validation ([lib/creator.ts](src/lib/creator.ts)).
- Route-group structure `(auth) / (buyer) / (creator)` is the right idea (just needs URL prefixes fixed).
- `.env.example` already anticipates SSLCommerz and Resend.

---

## Production roadmap (in order)

### Phase 0 — Foundation (≈1 week)
- [ ] Upgrade Next.js (latest patched), React 19, `npm audit fix`
- [ ] Supabase CLI + `supabase/migrations/`; regenerate `types/database.ts`
- [ ] Replace both clients with `@supabase/ssr`; add `middleware.ts` for session refresh + route guards
- [ ] Move creator routes under a real `/creator/*` segment (`app/creator/...`), fix all links
- [ ] GitHub Actions CI: typecheck, lint, build
- [ ] Delete unused UI components; root layout with fonts, Header/Footer, CartProvider, Toaster

### Phase 1 — Lock down the database (≈1 week)
- [ ] Rewrite RLS per P0 #1–#7; add `admin` role via `app_metadata` (not editable by users)
- [ ] `handle_new_user` trigger on `auth.users` → creates `profiles`
- [ ] Split payout details into a private table
- [ ] `timestamptz`, `updated_at` triggers, `orders.tracking_number`, `orders.courier`, per-item fulfilment status (one order can span several creators)
- [ ] RLS tests (pgTAP or a script that tries each attack above with a normal user's JWT)

### Phase 2 — Real buyer flow (≈2 weeks)
- [ ] Home, category, search pages on real data (server components)
- [ ] Add to cart → cart page → checkout using `CartContext`
- [ ] `create_order` server action / Postgres function: prices from DB, stock check + decrement in a transaction, computes commission
- [ ] **SSLCommerz** integration (covers bKash, Nagad, cards): init payment → IPN webhook verifies with SSLCommerz validation API → marks `paid`. Also consider **Cash on Delivery** — very common in BD and may matter more than online payment at launch.
- [ ] Order confirmation email (Resend) / SMS
- [ ] Buyer orders list + detail on real session

### Phase 3 — Creator ops + admin (≈1–2 weeks)
- [ ] Creator: mark shipped with tracking; fix dashboard columns
- [ ] Admin: approve/verify creators, hide products, view orders, record payouts, handle disputes
- [ ] Pathao courier API (or manual tracking entry first)

### Phase 4 — Launch hardening
- [ ] Terms, Privacy, Seller Agreement, Refund policy pages (needed for SSLCommerz merchant approval anyway)
- [ ] Sentry, Vercel Analytics, uptime check
- [ ] SEO: metadata per product/shop, sitemap, OG images
- [ ] Rate limiting on auth / order creation; Supabase auth email templates; custom SMTP
- [ ] Backups (Supabase PITR on paid plan), separate staging + production Supabase projects
- [ ] Playwright smoke test: sign up → list product → buy → creator ships


---

## Resolution

| Finding | Fix | Verified by |
|---|---|---|
| P0 #1–3 fake payouts / order items / paid orders | Client writes to `orders`, `order_items`, `payments`, `payouts` revoked; all money flows through `place_order`, `confirm_payment` (service role only), `update_fulfillment`, `cancel_order` | `tests/db/security.test.ts` |
| P0 #4 public bank/bKash numbers | Moved to `creator_payout_details` (owner + admin only) | DB tests |
| P0 #5–6 self-verify / self-promote | Triggers protect `status`, `commission_rate`, `role`; shops start `pending` | DB tests |
| P0 #7 reviews without purchase | RLS requires a delivered order item; public view exposes first name only | DB tests |
| P0 #8 Next.js CVEs | Next 16.5 + React 19; `npm audit --omit=dev` → 0 vulnerabilities; audit gate in CI | CI |
| P0 #9 no route protection | `src/proxy.ts` session refresh + redirects; `requireViewer/Creator/Admin` in layouts | HTTP checks |
| P0 #10 unsigned Cloudinary uploads | Server-signed uploads scoped to `krafft/<kind>/<userId>`; DB only accepts Cloudinary URLs | unit + DB tests |
| P1 #1 fake checkout | Real checkout → `place_order` → SSLCommerz (validated server-side, IPN, idempotent) or COD | DB tests |
| P1 #2–3 mock home / dead cart | Real catalog queries; cart provider with server re-sync of price and stock | build |
| P1 #4–8 broken queries/columns | Rewritten against the new schema with typed client; `tsc` passes | typecheck |
| P1 #9–10 broken routes | Real `/creator/*` and `/admin/*` segments; categories via `/products?category=` | HTTP checks |
| P1 #11 signup/confirm/reset | Profile created by DB trigger; `/auth/confirm` handles token_hash + PKCE; reset flow | build |
| P1 #12 images config | Custom Cloudinary loader for `next/image` | unit test |
| P1 #13 overselling | Row locks + stock reservation; expiry cron releases unpaid stock | DB tests |
| P2 duplicated clients, `as any`, no migrations, `timestamp`, no admin, unused UI, React 18, no CI/tests | `@supabase/ssr` clients, `supabase/migrations`, `timestamptz`, admin panel, unused UI removed, GitHub Actions running typecheck, lint, 60 tests, build and audit | CI |

### Still requires the team (can't be done in code)

- Create Supabase staging + production projects, run `supabase db push`, configure auth URLs, SMTP and email templates
- SSLCommerz merchant approval and live keys; Cloudinary and Resend accounts
- Lawyer review of legal pages; real support contact in `src/lib/site.ts`
- End-to-end test against a real Supabase project (sign up → create shop → admin approves → buy → ship → deliver → payout)
