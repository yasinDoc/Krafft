# Feature: Courier booking (Pathao / Steadfast) for COD orders

Branch: `feat/courier-booking`. Status: **implemented**, waiting for a manual test
against real courier accounts (see §10).

## 0. What was built, and where it differs from the first draft below

- **Migration** `supabase/migrations/20261207000000_courier_booking.sql`: tables
  `creator_courier_accounts` and `shipments`, plus functions.
- **Booking happens in two steps, and only server code can run them.** All write functions
  can be called with the service role only. The server action checks who the creator is,
  then passes `p_creator`:
  - `begin_shipment(order, creator, courier)` holds the (order, shop) slot so nothing else
    can book it. It also checks the creator owns the items, and **computes the COD amount
    in SQL**. That SQL amount is the one sent to the courier. `codAmountFor()` uses the same
    rule, only to display the amount.
  - `record_shipment(...)` saves the consignment and moves the shop's `processing` items to `shipped`.
  - `cancel_shipment_booking(...)` frees the slot again if the courier call fails.
  - A slot stuck in `booking` for more than 10 minutes is freed automatically.
  - A double click therefore can't book two parcels.
- **Booking needs every one of the shop's items in the order to still be `processing`.**
  Mixing hand-entered and booked parcels within one shop's order is refused.
- **Buyers can't cancel once a parcel is booked.** `cancel_order` now refuses when a
  shipment exists, including while the courier call is still running.
- **`apply_courier_status`** only moves items `shipped → delivered`. It never moves a
  delivered parcel backwards, and it records unknown statuses without acting on them. It
  returns the IDs of items it delivered, so the server can send their emails.
- **Webhook authentication.** Krafft generates a random secret for each connected account
  (`webhook_secret`). The creator pastes the callback URL and this secret into the courier
  panel: Steadfast sends it as a Bearer token, Pathao as the `X-PATHAO-Signature` header.
  The webhook checks the secret against the shop that booked the parcel, then re-fetches
  the status from the courier's API. It never trusts the status in the request body.
- **Browser access to shipments.** Browsers can read only safe columns, using column-level
  grants. `raw` and `delivery_fee` stay server-side. The shop, the buyer and admins (with
  two-factor sign-in) can see a shipment.
- **Sync cron** `/api/cron/sync-shipments` runs once a day at 04:30 UTC, because the
  Vercel Hobby plan only allows daily crons. Creators can also click "Check status" on any
  booked parcel.
- **UI**
  - `/creator/settings` → Courier accounts: connect, update or disconnect an account, and
    copy the webhook URL and secret.
  - `/creator/orders` → "Book with X": shows the COD amount, asks to confirm, and has a
    Pathao city and zone picker. The manual tracking form is still there. Booked parcels
    show their status, a tracking link and "Check status".
  - Buyer order page: a Steadfast tracking link.
  - `/admin/orders`: one line per parcel, with the raw courier status.
- **Tests**
  - `tests/unit/couriers.test.ts` (28 tests): COD amount, status mapping, encryption, both
    clients, and the webhook.
  - `tests/db/couriers.test.ts` (12 tests): booking, the COD amount, the one-parcel rule,
    idempotent status updates, commission owed after delivery, and permissions.

The sections below are the original design notes, kept for context.

---

## 1. Goal

Today a creator ships a parcel by hand. They book it in their courier's merchant
panel, then type the courier name and tracking number into
`/creator/orders` (`fulfillment-form.tsx` → `updateFulfillment` → RPC
`update_fulfillment`). They also have to come back and click "Mark delivered".

After this feature:

1. A creator connects their **own** Pathao or Steadfast merchant account once,
   in `/creator/settings`.
2. On a `processing` order, a **"Book with Steadfast/Pathao"** button creates the
   parcel through the courier API. The COD amount is filled in automatically. The
   item moves to `shipped` with the courier and consignment ID saved.
3. Courier status updates (webhook, plus a polling cron as backup) move the item to
   `delivered` automatically, which completes the order the way the existing RPC does.
4. Manual entry (the current form) keeps working for every other courier.

## 2. Business rules that must not change

These come from `supabase/migrations/20261205000000_money_flow.sql`; read its header.

- **Each creator ships with their own courier account.** Krafft never holds
  courier credentials of its own and never receives COD cash. The creator's
  courier collects it and pays the creator.
- **One parcel per shop per order.** Shipping is charged per shop
  (`shipping_fee_for`, `order_items.shipping_share`). So a booking covers *all*
  of one creator's `order_items` in one order, not a single item.
- **COD amount for a parcel** = sum of that creator's item `subtotal` in the order
  plus their `shipping_share`. For `sslcommerz` (prepaid) orders the COD amount is **0**.
  Implement this in `codAmountFor()` (`src/lib/couriers/index.ts`) and unit-test it.
- COD commission accounting (`creator_balance`, `cod_commission_owed`) is
  driven by `fulfillment_status = 'delivered'`, so it needs no change. Do **not**
  mark items delivered from anything except a verified courier status.
- Status transitions stay enforced in SQL (`update_fulfillment`): processing →
  shipped → delivered. Don't loosen them in TypeScript.

## 3. Database (new migration, to write)

Create `supabase/migrations/2026120700000_courier_booking.sql`. Use a timestamp
later than the last migration. Proposed shape:

```sql
-- Creator's courier merchant credentials. One row per (creator, courier).
create table public.creator_courier_accounts (
  creator_id   uuid not null references public.creator_profiles (user_id) on delete cascade,
  courier      text not null check (courier in ('steadfast', 'pathao')),
  -- AES-256-GCM ciphertext of a JSON blob (see src/lib/couriers/crypto.ts).
  -- Never returned to the browser. Only server code using the service role reads it.
  credentials  text not null,
  -- Pathao only: the merchant store parcels are booked against.
  store_id     text,
  label        text check (char_length(label) <= 60),  -- e.g. "Steadfast (…a1b2)" for the UI
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  primary key (creator_id, courier)
);
alter table public.creator_courier_accounts enable row level security;
-- No select policy for authenticated: the creator sees connection status through
-- an RPC that returns (courier, label, connected_at) only, never `credentials`.

-- One row per booked parcel (= one creator's items in one order).
create table public.shipments (
  id              uuid primary key default gen_random_uuid(),
  order_id        uuid not null references public.orders (id) on delete cascade,
  creator_id      uuid not null references public.creator_profiles (user_id),
  courier         text not null,
  consignment_id  text not null,
  tracking_code   text,
  cod_amount      numeric(12,2) not null check (cod_amount >= 0),
  courier_status  text,            -- raw status string from the courier
  delivery_fee    numeric(12,2),   -- what the courier charged the creator, if reported
  raw             jsonb,           -- last API/webhook payload, for support
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (order_id, creator_id),   -- one parcel per shop per order
  unique (courier, consignment_id)
);
alter table public.shipments enable row level security;
-- Policy: creator selects own rows, buyer selects rows of own orders, admin all.
```

Plus these RPCs (`security definer`, `set search_path = ''`, following the style of
`update_fulfillment`):

- `record_shipment(p_order uuid, p_courier text, p_consignment text, p_tracking text, p_cod numeric, p_raw jsonb)`.
  Called by the server action after a successful booking. It inserts into `shipments`
  and moves **all** the caller's `processing` items in that order to `shipped`
  (reuse `update_fulfillment`'s rules), all in one transaction.
- `apply_courier_status(p_courier text, p_consignment text, p_status text, p_raw jsonb)`.
  **Service role only.** Called by the webhook and the cron. It maps the status (see §5).
  On `delivered` it marks the shipment's items delivered; on cancel/return it only
  records the status and flags the shipment for the creator/admin (see §7).
  It must be idempotent: the same webhook delivered twice is a no-op.
- `get_creator_courier_accounts()` returns `(courier, label, store_id, connected_at)` for `auth.uid()`.

Mirror the new tables in `tests/db/` (PGlite harness) and add DB tests next to
`tests/db/money-flow.test.ts`. Regenerate types with `npm run db:types`.

## 4. Code layout (scaffolded)

| File | Purpose |
|---|---|
| `src/lib/couriers/types.ts` | `CourierClient` interface, request/response types, `CourierId`. **Done.** |
| `src/lib/couriers/index.ts` | Registry `getCourier(id)`, `codAmountFor()`, `isCourierId()`. TODOs. |
| `src/lib/couriers/steadfast.ts` | Steadfast client. TODOs. |
| `src/lib/couriers/pathao.ts` | Pathao client (OAuth token, city/zone lookup). TODOs. |
| `src/lib/couriers/status.ts` | Raw courier status → `NormalizedStatus`. TODOs. |
| `src/lib/couriers/crypto.ts` | Encrypt/decrypt stored credentials. TODOs. |
| `src/lib/actions/courier.ts` | Server actions: connect/disconnect account, `bookShipment`. TODOs. |
| `src/app/api/couriers/[courier]/webhook/route.ts` | Courier status webhook. TODOs. |
| `src/app/api/cron/sync-shipments/route.ts` | Poll status of open shipments (backup for missed webhooks). TODOs. |
| `tests/unit/couriers.test.ts` | `it.todo` list; fill in. |

UI still to build (not scaffolded; follow the existing component style in `src/components/ui`):

- `/creator/settings`: a "Courier accounts" card (connect Steadfast with API key and
  secret; connect Pathao with client id, client secret, email, password and store).
  Show only `label` and status after saving, never the secret.
- `/creator/orders`: in `fulfillment-form.tsx`, when the creator has a connected
  courier, show "Book with X" above the manual form. Show the computed COD amount
  before confirming. On Pathao, a city/zone picker is needed (see §6).
- `/orders/[id]` (buyer): show the tracking code and a courier tracking link when a shipment exists.
- `/admin/orders`: show the shipment row and raw courier status.

## 5. Courier APIs

> Verify every endpoint and field against the courier's current docs before
> coding. The ones below were correct at the time of writing but change often.

### Steadfast (simplest; start here)
- Base: `https://portal.packzy.com/api/v1`
- Auth headers: `Api-Key`, `Secret-Key`, `Content-Type: application/json`
- Create: `POST /create_order` with `{ invoice, recipient_name, recipient_phone,
  recipient_address, cod_amount, note }` → `{ status: 200, consignment: { consignment_id, tracking_code, status } }`
- Status: `GET /status_by_cid/{consignment_id}` → `{ delivery_status }`
- Webhook: configured in the merchant panel. Verify by the shared bearer token the
  panel lets the creator set (store it with the credentials).
- `invoice` must be unique per merchant: use `${order_number}-${creatorShortId}`.

### Pathao Courier (Merchant API)
- Base: sandbox `https://courier-api-sandbox.pathao.com`, live `https://api-hermes.pathao.com`
- Token: `POST /aladdin/api/v1/issue-token` with `{ client_id, client_secret, username,
  password, grant_type: "password" }` → `access_token`, `refresh_token`, `expires_in`.
  Cache it per creator (in memory, or encrypted in the DB); refresh before expiry.
- Stores: `GET /aladdin/api/v1/stores`
- Cities: `GET /aladdin/api/v1/city-list`; zones: `GET /aladdin/api/v1/cities/{city_id}/zone-list`
- Create: `POST /aladdin/api/v1/orders` with `{ store_id, merchant_order_id, recipient_name,
  recipient_phone, recipient_address, recipient_city, recipient_zone, delivery_type: 48,
  item_type: 2, item_quantity, item_weight, amount_to_collect, item_description }`
  → `data.consignment_id`
- Status: `GET /aladdin/api/v1/orders/{consignment_id}/info`
- Webhook: set in the merchant panel with a secret. Verify the signature header
  according to Pathao's docs.

### Status mapping (`src/lib/couriers/status.ts`)
`NormalizedStatus = 'booked' | 'in_transit' | 'delivered' | 'partial_delivered' | 'returned' | 'cancelled' | 'unknown'`

Only `delivered` moves Krafft's `fulfillment_status`. `partial_delivered`,
`returned` and `cancelled` are recorded and surfaced to the creator and admin, but
are not automated in v1 (see §7). Unknown strings are logged and stored, never guessed.

## 6. Address problem (Pathao)

Krafft stores `shipping_city` as free text and `shipping_area` as
`inside_dhaka`/`outside_dhaka`. Pathao needs numeric city and zone IDs. For v1, let the
creator pick city and zone in the booking dialog (pre-select by fuzzy-matching
`shipping_city`). Don't change checkout in this branch.

## 7. Out of scope for v1 (write them down, don't build them)
- Returns and refused parcels: no `returned` fulfillment status exists yet.
  Record `courier_status = returned` and show a banner; admin handles it manually.
- Automatic reconciliation of courier payouts against COD collected.
- Krafft-owned courier account / platform-managed logistics.
- RedX, Paperfly and other couriers (the `CourierClient` interface makes these easy to add later).

## 8. Security checklist
- [ ] Credentials are encrypted at rest with `COURIER_CREDENTIALS_KEY` (32-byte, base64) and decrypted only in `server-only` modules.
- [ ] Credentials never appear in an RPC result, a log line, an error message or an alert.
- [ ] Webhook verifies the token/signature **and** re-fetches status from the courier API before trusting it.
- [ ] `apply_courier_status` is granted to `service_role` only.
- [ ] `bookShipment` checks that the caller owns the items (RPC does this) and is rate-limited (`src/lib/rate-limit.ts`).
- [ ] Booking twice for the same (order, creator) is impossible (unique constraint + check before the API call).
- [ ] Add courier API hosts to `connect-src` in `src/lib/csp.ts` only if called from the browser (they shouldn't be).

## 9. Done means
- `npm run check` passes (typecheck, lint, unit and DB tests).
- New unit tests: `codAmountFor`, status mapping, both clients (with `fetch` stubbed like `tests/unit/sms.test.ts`), crypto round-trip, and webhook verification.
- New DB tests: `record_shipment` moves only the caller's items, `apply_courier_status` is idempotent, and COD commission is owed after a webhook delivery.
- Manual test against the Steadfast and Pathao sandboxes, noted in the PR description.
- No test file imports from another test file (`from tests.x` / `../other.test`). This breaks CI.

## 10. Before turning it on in production
1. Set `COURIER_CREDENTIALS_KEY` in Vercel (32 random bytes, base64). Until it's set,
   Settings shows "Courier booking isn't switched on yet" and nothing else changes.
   **Never change it afterwards**: stored logins could no longer be decrypted, and every
   creator would have to reconnect.
2. Push the migration to Supabase.
3. **Steadfast** has no sandbox. Test with a real merchant account: connect it, book one
   parcel, then cancel it in the Steadfast panel. The webhook payload is not in Steadfast's
   public API doc. Before relying on webhooks, confirm with Steadfast that it carries
   `consignment_id` and sends the token as `Authorization: Bearer`. The daily sync and
   "Check status" work without webhooks.
4. **Pathao**: the field names come from Pathao's merchant API and could not be checked
   against the docs, which need a merchant login. Run the full flow on the sandbox
   (`PATHAO_BASE_URL=https://courier-api-sandbox.pathao.com`) before switching to live.
   - The webhook integration check expects the header
     `X-Pathao-Merchant-Webhook-Integration-Secret`.
   - If Pathao's docs give a different value, set `PATHAO_WEBHOOK_INTEGRATION_SECRET`.
