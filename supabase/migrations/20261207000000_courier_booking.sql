-- =============================================================================
-- Courier booking: creators book Steadfast / Pathao parcels from the dashboard
-- (docs/features/COURIER_BOOKING.md).
--
--   * Each creator connects their OWN courier merchant account. Krafft stores the
--     login encrypted (AES-256-GCM, done by the server) and never returns it.
--   * One parcel per shop per order: a shipment covers all of one creator's items
--     in one order. COD to collect = their item subtotals + their delivery share.
--   * Courier status updates only ever move items shipped -> delivered, which is
--     what the existing COD commission accounting keys off.
--
-- Booking is two-phase so a double click or a retry can't book two parcels:
--   begin_shipment  reserves the (order, creator) slot and computes the COD amount
--   record_shipment fills in the courier's consignment and marks the items shipped
--   cancel_shipment_booking releases the slot if the courier call failed.
-- All four write functions are server-only (service role); the server checks who
-- the creator is before calling them.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table public.creator_courier_accounts (
  creator_id     uuid not null references public.creator_profiles (user_id) on delete cascade,
  courier        text not null check (courier in ('steadfast', 'pathao')),
  -- "v1:" + base64(iv | tag | AES-256-GCM ciphertext). Only the server can read it.
  credentials    text not null check (credentials like 'v1:%' and char_length(credentials) <= 4000),
  store_id       text check (char_length(store_id) <= 40),
  label          text not null check (char_length(label) between 1 and 80),
  -- Krafft-generated secret the creator pastes into the courier's webhook settings.
  webhook_secret text not null unique check (char_length(webhook_secret) between 32 and 128),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  primary key (creator_id, courier)
);

create trigger creator_courier_accounts_updated_at before update on public.creator_courier_accounts
  for each row execute function public.set_updated_at();

alter table public.creator_courier_accounts enable row level security;
-- No policies: browsers never read or write this table (see get_creator_courier_accounts).
revoke all on public.creator_courier_accounts from anon, authenticated;

create table public.shipments (
  id              uuid primary key default gen_random_uuid(),
  order_id        uuid not null references public.orders (id) on delete cascade,
  creator_id      uuid not null references public.creator_profiles (user_id),
  courier         text not null check (courier in ('steadfast', 'pathao')),
  -- 'booking' = slot reserved, courier call in flight. The rest is the normalised courier status.
  status          text not null default 'booking' check (status in (
                    'booking', 'booked', 'in_transit', 'delivered', 'partial_delivered', 'returned', 'cancelled', 'unknown')),
  consignment_id  text check (char_length(consignment_id) <= 64),
  tracking_code   text check (char_length(tracking_code) <= 64),
  cod_amount      numeric(12,2) not null check (cod_amount >= 0),
  courier_status  text check (char_length(courier_status) <= 80), -- raw status string from the courier
  delivery_fee    numeric(12,2) check (delivery_fee >= 0),         -- what the courier charges the creator
  raw             jsonb,                                           -- last courier payload, for support
  last_checked_at timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (order_id, creator_id),     -- one parcel per shop per order
  unique (courier, consignment_id),
  check (status = 'booking' or consignment_id is not null)
);

create index shipments_creator_idx on public.shipments (creator_id, created_at desc);
create index shipments_open_idx on public.shipments (last_checked_at nulls first)
  where status in ('booked', 'in_transit', 'unknown');

create trigger shipments_updated_at before update on public.shipments
  for each row execute function public.set_updated_at();

alter table public.shipments enable row level security;
create policy shipments_select on public.shipments for select to authenticated using (
  creator_id = (select auth.uid())
  or public.is_admin()
  or exists (select 1 from public.orders o where o.id = order_id and o.buyer_id = (select auth.uid()))
);
-- Browsers may read only these columns (raw payloads and the courier's fee stay server-side).
revoke all on public.shipments from anon, authenticated;
grant select (id, order_id, creator_id, courier, status, consignment_id, tracking_code, cod_amount,
              courier_status, created_at, updated_at)
  on public.shipments to authenticated;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
-- Same rule as update_fulfillment: everything delivered -> order complete, COD paid.
create or replace function public._complete_order_if_done(p_order uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from public.order_items
    where order_id = p_order and fulfillment_status not in ('delivered', 'cancelled')
  ) then
    update public.orders
    set status = 'completed',
        payment_status = case when payment_method = 'cod' then 'paid'::public.payment_status else payment_status end,
        paid_at = coalesce(paid_at, now())
    where id = p_order and status = 'confirmed';
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Booking (server only)
-- ---------------------------------------------------------------------------
create or replace function public.begin_shipment(p_order uuid, p_creator uuid, p_courier text)
returns table (shipment_id uuid, cod_amount numeric, item_count int, order_number text)
language plpgsql security definer set search_path = '' as $$
declare
  v_order public.orders;
  v_ship  public.shipments;
  v_cod   numeric(12,2);
  v_count int;
begin
  if p_courier is null or p_courier not in ('steadfast', 'pathao') then
    raise exception 'Unknown courier.' using errcode = '22023';
  end if;
  if not exists (select 1 from public.creator_courier_accounts a where a.creator_id = p_creator and a.courier = p_courier) then
    raise exception 'Connect your courier account in Settings first.' using errcode = '22023';
  end if;

  select * into v_order from public.orders o where o.id = p_order for update;
  if v_order.id is null
     or not exists (select 1 from public.order_items oi where oi.order_id = p_order and oi.creator_id = p_creator) then
    raise exception 'Order not found.' using errcode = 'P0002';
  end if;
  if v_order.status <> 'confirmed' then
    raise exception 'This order is not ready for fulfilment.' using errcode = '22023';
  end if;

  select * into v_ship from public.shipments s where s.order_id = p_order and s.creator_id = p_creator for update;
  if v_ship.id is not null then
    if v_ship.status = 'booking' and v_ship.created_at < now() - interval '10 minutes' then
      delete from public.shipments s where s.id = v_ship.id; -- abandoned attempt
    elsif v_ship.status = 'booking' then
      raise exception 'This parcel is being booked already. Refresh the page in a moment.' using errcode = '22023';
    else
      raise exception 'A parcel is already booked for this order.' using errcode = '22023';
    end if;
  end if;

  if exists (
    select 1 from public.order_items oi
    where oi.order_id = p_order and oi.creator_id = p_creator and oi.fulfillment_status not in ('processing', 'cancelled')
  ) then
    raise exception 'Part of this order was already marked as shipped. Update the rest by hand.' using errcode = '22023';
  end if;

  select count(*)::int, coalesce(sum(oi.subtotal + oi.shipping_share), 0)
  into v_count, v_cod
  from public.order_items oi
  where oi.order_id = p_order and oi.creator_id = p_creator and oi.fulfillment_status = 'processing';
  if v_count = 0 then
    raise exception 'Nothing in this order is waiting to ship.' using errcode = '22023';
  end if;
  if v_order.payment_method <> 'cod' then
    v_cod := 0; -- paid online: the courier collects nothing
  end if;

  insert into public.shipments (order_id, creator_id, courier, cod_amount)
  values (p_order, p_creator, p_courier, v_cod)
  returning * into v_ship;

  return query select v_ship.id, v_cod, v_count, v_order.order_number;
end $$;

create or replace function public.record_shipment(
  p_shipment uuid, p_consignment text, p_tracking text, p_courier_status text,
  p_status text, p_delivery_fee numeric, p_raw jsonb
) returns public.shipments language plpgsql security definer set search_path = '' as $$
declare v_ship public.shipments;
begin
  select * into v_ship from public.shipments where id = p_shipment for update;
  if v_ship.id is null or v_ship.status <> 'booking' then
    raise exception 'Shipment not found.' using errcode = 'P0002';
  end if;
  if coalesce(trim(p_consignment), '') = '' then
    raise exception 'Consignment ID is required.' using errcode = '22023';
  end if;

  update public.shipments
  set consignment_id  = left(trim(p_consignment), 64),
      tracking_code   = nullif(left(trim(coalesce(p_tracking, '')), 64), ''),
      courier_status  = left(p_courier_status, 80),
      status          = case when p_status in ('booked', 'in_transit', 'delivered', 'partial_delivered', 'returned', 'cancelled')
                             then p_status else 'booked' end,
      delivery_fee    = case when p_delivery_fee >= 0 then p_delivery_fee end,
      raw             = p_raw,
      last_checked_at = now()
  where id = p_shipment
  returning * into v_ship;

  update public.order_items
  set fulfillment_status = 'shipped',
      courier            = case v_ship.courier when 'steadfast' then 'Steadfast' else 'Pathao' end,
      tracking_number    = left(coalesce(v_ship.tracking_code, v_ship.consignment_id), 80),
      shipped_at         = now()
  where order_id = v_ship.order_id and creator_id = v_ship.creator_id and fulfillment_status = 'processing';

  return v_ship;
end $$;

-- The courier call failed: release the slot so the creator can try again.
create or replace function public.cancel_shipment_booking(p_shipment uuid)
returns void language sql security definer set search_path = '' as $$
  delete from public.shipments where id = p_shipment and status = 'booking';
$$;

-- ---------------------------------------------------------------------------
-- Courier status updates (webhook + sync cron; server only). Idempotent.
-- p_status is the normalised status (src/lib/couriers/status.ts). Only
-- 'delivered' changes fulfilment; returns/cancellations are recorded for people.
-- ---------------------------------------------------------------------------
create or replace function public.apply_courier_status(
  p_courier text, p_consignment text, p_courier_status text, p_status text, p_raw jsonb
) returns table (shipment_id uuid, order_id uuid, status text, changed boolean, delivered_items uuid[])
language plpgsql security definer set search_path = '' as $$
declare
  v_ship  public.shipments;
  v_new   text;
  v_items uuid[] := '{}';
begin
  select * into v_ship from public.shipments s
  where s.courier = p_courier and s.consignment_id = p_consignment
  for update;
  if v_ship.id is null then
    return; -- not ours (or not booked through Krafft)
  end if;

  v_new := case
    when v_ship.status = 'delivered' then 'delivered' -- never moves backwards
    when p_status in ('booked', 'in_transit', 'delivered', 'partial_delivered', 'returned', 'cancelled') then p_status
    else v_ship.status                                -- unknown strings are stored, not acted on
  end;

  update public.shipments s
  set status = v_new,
      courier_status = coalesce(left(p_courier_status, 80), s.courier_status),
      raw = coalesce(p_raw, s.raw),
      last_checked_at = now()
  where s.id = v_ship.id;

  if v_new = 'delivered' then
    perform 1 from public.orders o where o.id = v_ship.order_id and o.status = 'confirmed' for update;
    if found then
      with d as (
        update public.order_items oi
        set fulfillment_status = 'delivered', delivered_at = now()
        where oi.order_id = v_ship.order_id and oi.creator_id = v_ship.creator_id and oi.fulfillment_status = 'shipped'
        returning oi.id
      )
      select coalesce(array_agg(d.id), '{}') into v_items from d;
      perform public._complete_order_if_done(v_ship.order_id);
    end if;
  end if;

  return query select v_ship.id, v_ship.order_id, v_new,
    (v_new is distinct from v_ship.status or cardinality(v_items) > 0), v_items;
end $$;

-- ---------------------------------------------------------------------------
-- Creator: which couriers are connected (never the credentials)
-- ---------------------------------------------------------------------------
create or replace function public.get_creator_courier_accounts()
returns table (courier text, label text, store_id text, webhook_secret text, connected_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select a.courier, a.label, a.store_id, a.webhook_secret, a.created_at
  from public.creator_courier_accounts a
  where a.creator_id = auth.uid()
  order by a.courier;
$$;

-- ---------------------------------------------------------------------------
-- A booked parcel can't be cancelled from Krafft (cancel it with the courier first).
-- Same as 20261205000000_money_flow.sql plus the shipment check.
-- ---------------------------------------------------------------------------
create or replace function public.cancel_order(p_order uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v public.orders;
begin
  select * into v from public.orders where id = p_order for update;
  if v.id is null or (v.buyer_id <> auth.uid() and not public.is_admin()) then
    raise exception 'Order not found.' using errcode = 'P0002';
  end if;
  if v.status = 'cancelled' then return; end if;
  if v.status = 'completed' or exists (
    select 1 from public.order_items where order_id = p_order and fulfillment_status in ('shipped', 'delivered')
  ) or exists (
    select 1 from public.shipments where order_id = p_order and status <> 'cancelled'
  ) then
    raise exception 'This order has already shipped and can no longer be cancelled.' using errcode = '22023';
  end if;
  if v.payment_status = 'paid' and not public.is_admin() then
    raise exception 'Paid orders are cancelled by our support team so we can refund you. Please contact us.'
      using errcode = '42501';
  end if;

  perform public._cancel_order(p_order);
  if v.payment_status = 'paid' then
    update public.orders set refund_due_at = now() where id = p_order;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------
revoke all on function public._complete_order_if_done(uuid) from public, anon, authenticated;
revoke all on function public.begin_shipment(uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.record_shipment(uuid, text, text, text, text, numeric, jsonb) from public, anon, authenticated;
revoke all on function public.cancel_shipment_booking(uuid) from public, anon, authenticated;
revoke all on function public.apply_courier_status(text, text, text, text, jsonb) from public, anon, authenticated;
revoke all on function public.get_creator_courier_accounts() from public, anon;
revoke all on function public.cancel_order(uuid) from public, anon;

grant execute on function public.begin_shipment(uuid, uuid, text)                             to service_role;
grant execute on function public.record_shipment(uuid, text, text, text, text, numeric, jsonb) to service_role;
grant execute on function public.cancel_shipment_booking(uuid)                                to service_role;
grant execute on function public.apply_courier_status(text, text, text, text, jsonb)          to service_role;
grant execute on function public.get_creator_courier_accounts()                               to authenticated;
grant execute on function public.cancel_order(uuid)                                           to authenticated;
