-- =============================================================================
-- Money flow fixes (docs/PRODUCTION_READINESS.md P0-4, P0-5, P1-2, P1-3)
--
-- Business model (documented in /seller-terms):
--   * Creators ship with their own courier account, so they pay the courier and
--     keep each shop's delivery fee (order_items.shipping_share).
--   * Online payments (SSLCommerz) are collected by Krafft: Krafft owes the
--     creator  subtotal − commission + shipping_share  once delivered.
--   * Cash on delivery is collected by the creator's courier, so the creator
--     already holds the cash: the creator owes Krafft the commission.
--   * available = online earnings − COD commission owed − payouts + collections.
--     Negative means the creator owes Krafft.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Schema
-- ---------------------------------------------------------------------------
alter table public.order_items
  add column shipping_share numeric(12,2) not null default 0 check (shipping_share >= 0);

alter table public.orders
  add column refund_due_at    timestamptz,
  add column refunded_at      timestamptz,
  add column refund_reference text check (char_length(refund_reference) <= 120);

create index orders_refund_due_idx on public.orders (refund_due_at)
  where refund_due_at is not null and refunded_at is null;

-- Payouts record money in both directions:
--   payout     = Krafft paid the creator
--   collection = the creator paid Krafft (COD commission)
alter table public.payouts
  add column kind text not null default 'payout' check (kind in ('payout', 'collection'));

-- ---------------------------------------------------------------------------
-- place_order: COD-aware rate limits + per-shop delivery fee share
-- ---------------------------------------------------------------------------
create or replace function public.place_order(
  p_items jsonb,
  p_shipping jsonb,
  p_payment_method public.payment_method
) returns public.orders
language plpgsql security definer set search_path = '' as $$
declare
  v_buyer     uuid := auth.uid();
  v_order     public.orders;
  v_item      record;
  v_subtotal  numeric(12,2) := 0;
  v_parcels   int;
  v_area      text := p_shipping ->> 'area';
  v_recent    int;
  v_ids       uuid[];
  v_qtys      int[];
begin
  if v_buyer is null then
    raise exception 'You need to sign in to place an order.' using errcode = '28000';
  end if;

  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Your cart is empty.' using errcode = '22023';
  end if;
  if jsonb_array_length(p_items) > 30 then
    raise exception 'Too many items in one order.' using errcode = '22023';
  end if;

  if v_area not in ('inside_dhaka', 'outside_dhaka')
     or coalesce(trim(p_shipping ->> 'name'), '') = ''
     or coalesce(p_shipping ->> 'phone', '') !~ '^01[3-9][0-9]{8}$'
     or char_length(coalesce(trim(p_shipping ->> 'address'), '')) < 8
     or coalesce(trim(p_shipping ->> 'city'), '') = '' then
    raise exception 'Please check your shipping details.' using errcode = '22023';
  end if;

  -- Abuse guards. Serialise per buyer so two parallel requests can't both pass.
  perform pg_advisory_xact_lock(hashtextextended('place_order:' || v_buyer::text, 0));

  select count(*) into v_recent from public.orders
  where buyer_id = v_buyer and status = 'pending_payment' and created_at > now() - interval '1 hour';
  if v_recent >= 5 then
    raise exception 'Too many unpaid orders. Please complete or cancel one first.' using errcode = '53400';
  end if;

  select count(*) into v_recent from public.orders
  where buyer_id = v_buyer and status <> 'cancelled' and created_at > now() - interval '1 hour';
  if v_recent >= 10 then
    raise exception 'You have placed a lot of orders in the last hour. Please try again later.' using errcode = '53400';
  end if;

  if p_payment_method = 'cod' then
    select count(*) into v_recent from public.orders
    where buyer_id = v_buyer and payment_method = 'cod' and status = 'confirmed';
    if v_recent >= 3 then
      raise exception 'You already have 3 cash-on-delivery orders on the way. Please wait for one to arrive, or pay online.'
        using errcode = '53400';
    end if;
  end if;

  -- Collapse duplicate lines.
  select array_agg(product_id order by product_id), array_agg(quantity order by product_id)
  into v_ids, v_qtys
  from (
    select (e ->> 'product_id')::uuid as product_id, sum((e ->> 'quantity')::int)::int as quantity
    from jsonb_array_elements(p_items) e
    group by 1
  ) x;

  if exists (select 1 from unnest(v_qtys) q where q < 1 or q > 20) then
    raise exception 'Quantity must be between 1 and 20.' using errcode = '22023';
  end if;

  -- Lock product rows in a stable order (prevents overselling and deadlocks).
  perform 1 from public.products p where p.id = any (v_ids) order by p.id for update;

  for v_item in
    select c.product_id, c.quantity, p.title, p.price, p.stock, p.status, p.creator_id,
           p.images[1] as image, cp.status as creator_status, cp.commission_rate
    from unnest(v_ids, v_qtys) as c(product_id, quantity)
    left join public.products p on p.id = c.product_id
    left join public.creator_profiles cp on cp.user_id = p.creator_id
  loop
    if v_item.title is null or v_item.status <> 'active' or v_item.creator_status <> 'approved' then
      raise exception 'An item in your cart is no longer available.' using errcode = 'P0002';
    end if;
    if v_item.creator_id = v_buyer then
      raise exception 'You cannot buy your own product.' using errcode = '22023';
    end if;
    if v_item.stock < v_item.quantity then
      raise exception 'Only % left of "%".', v_item.stock, v_item.title using errcode = 'P0001';
    end if;
    v_subtotal := v_subtotal + v_item.price * v_item.quantity;
  end loop;

  select count(distinct p.creator_id) into v_parcels
  from unnest(v_ids, v_qtys) as c(product_id, quantity) join public.products p on p.id = c.product_id;

  insert into public.orders (
    buyer_id, status, payment_method, subtotal, shipping_fee, total,
    shipping_name, shipping_phone, shipping_address, shipping_city, shipping_area, notes, expires_at
  ) values (
    v_buyer,
    case when p_payment_method = 'cod' then 'confirmed'::public.order_status
         else 'pending_payment'::public.order_status end,
    p_payment_method,
    v_subtotal,
    public.shipping_fee_for(v_area, v_parcels),
    v_subtotal + public.shipping_fee_for(v_area, v_parcels),
    left(trim(p_shipping ->> 'name'), 120),
    p_shipping ->> 'phone',
    left(trim(p_shipping ->> 'address'), 500),
    left(trim(p_shipping ->> 'city'), 80),
    v_area,
    nullif(left(trim(coalesce(p_shipping ->> 'notes', '')), 500), ''),
    case when p_payment_method = 'cod' then null else now() + interval '30 minutes' end
  ) returning * into v_order;

  -- Each shop ships one parcel and keeps that parcel's delivery fee, recorded
  -- on its first item so sum(shipping_share) = orders.shipping_fee.
  insert into public.order_items (
    order_id, product_id, creator_id, product_title, product_image, quantity,
    unit_price, subtotal, commission_rate, commission_amount, creator_payout,
    shipping_share, fulfillment_status
  )
  select v_order.id, p.id, p.creator_id, p.title, p.images[1], c.quantity,
         p.price, p.price * c.quantity, cp.commission_rate,
         round(p.price * c.quantity * cp.commission_rate, 2),
         p.price * c.quantity - round(p.price * c.quantity * cp.commission_rate, 2),
         case when row_number() over (partition by p.creator_id order by p.id) = 1
              then public.shipping_fee_for(v_area, 1) else 0 end,
         case when p_payment_method = 'cod' then 'processing'::public.fulfillment_status
              else 'pending'::public.fulfillment_status end
  from unnest(v_ids, v_qtys) as c(product_id, quantity)
  join public.products p on p.id = c.product_id
  join public.creator_profiles cp on cp.user_id = p.creator_id;

  -- Reserve stock now; released if the order is cancelled or expires.
  update public.products p
  set stock  = p.stock - c.quantity,
      status = case when p.stock - c.quantity = 0 then 'sold_out'::public.product_status else p.status end
  from unnest(v_ids, v_qtys) as c(product_id, quantity) where p.id = c.product_id;

  return v_order;
end $$;

-- ---------------------------------------------------------------------------
-- Refunds: cancelling a paid order marks a refund as DUE (not done)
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

-- Admin records that the refund was actually sent (e.g. in the SSLCommerz panel).
create or replace function public.mark_refunded(p_order uuid, p_reference text)
returns public.orders language plpgsql security definer set search_path = '' as $$
declare v public.orders;
begin
  if not public.is_admin() then
    raise exception 'Not allowed.' using errcode = '42501';
  end if;
  if coalesce(trim(p_reference), '') = '' then
    raise exception 'Enter the refund reference from SSLCommerz.' using errcode = '22023';
  end if;
  select * into v from public.orders where id = p_order for update;
  if v.id is null then
    raise exception 'Order not found.' using errcode = 'P0002';
  end if;
  if v.refund_due_at is null or v.refunded_at is not null then
    raise exception 'This order has no refund due.' using errcode = '22023';
  end if;
  update public.orders
  set payment_status = 'refunded', refunded_at = now(), refund_reference = left(trim(p_reference), 120)
  where id = p_order returning * into v;
  return v;
end $$;

-- Paid after the order already expired: keep it cancelled and flag the refund.
create or replace function public.confirm_payment(
  p_tran_id text, p_val_id text, p_amount numeric, p_card_type text, p_raw jsonb
) returns public.orders language plpgsql security definer set search_path = '' as $$
declare
  v_pay   public.payments;
  v_order public.orders;
begin
  select * into v_pay from public.payments where tran_id = p_tran_id for update;
  if v_pay.id is null then
    raise exception 'Unknown transaction %', p_tran_id using errcode = 'P0002';
  end if;
  select * into v_order from public.orders where id = v_pay.order_id for update;

  if v_pay.status = 'paid' then
    return v_order; -- already processed (IPN + redirect both arrive)
  end if;
  if p_amount <> v_pay.amount then
    raise exception 'Amount mismatch for %', p_tran_id using errcode = '22023';
  end if;

  update public.payments
  set status = 'paid', val_id = p_val_id, card_type = p_card_type, raw = p_raw
  where id = v_pay.id;

  if v_order.status = 'cancelled' then
    update public.orders
    set payment_status = 'paid', paid_at = now(), refund_due_at = now(),
        notes = coalesce(notes || E'\n', '') || '[system] Paid after expiry — refund required.'
    where id = v_order.id returning * into v_order;
    return v_order;
  end if;

  update public.orders
  set status = 'confirmed', payment_status = 'paid', paid_at = now(), expires_at = null
  where id = v_order.id returning * into v_order;

  update public.order_items set fulfillment_status = 'processing'
  where order_id = v_order.id and fulfillment_status = 'pending';

  return v_order;
end $$;

-- ---------------------------------------------------------------------------
-- Creator-facing data: delivery fee share and the COD model
-- (return types change, so drop and recreate)
-- ---------------------------------------------------------------------------
drop function if exists public.get_creator_order_items();
create function public.get_creator_order_items()
returns table (
  item_id uuid, order_id uuid, order_number text, order_status public.order_status,
  payment_method public.payment_method, payment_status public.payment_status,
  product_id uuid, product_title text, product_image text, quantity int,
  unit_price numeric, subtotal numeric, commission_amount numeric, creator_payout numeric,
  shipping_share numeric,
  fulfillment_status public.fulfillment_status, courier text, tracking_number text,
  shipping_name text, shipping_phone text, shipping_address text, shipping_city text,
  created_at timestamptz, shipped_at timestamptz, delivered_at timestamptz
) language sql stable security definer set search_path = '' as $$
  select oi.id, o.id, o.order_number, o.status, o.payment_method, o.payment_status,
         oi.product_id, oi.product_title, oi.product_image, oi.quantity,
         oi.unit_price, oi.subtotal, oi.commission_amount, oi.creator_payout, oi.shipping_share,
         oi.fulfillment_status, oi.courier, oi.tracking_number,
         case when o.status in ('confirmed', 'completed') then o.shipping_name end,
         case when o.status in ('confirmed', 'completed') then o.shipping_phone end,
         case when o.status in ('confirmed', 'completed') then o.shipping_address end,
         case when o.status in ('confirmed', 'completed') then o.shipping_city end,
         oi.created_at, oi.shipped_at, oi.delivered_at
  from public.order_items oi
  join public.orders o on o.id = oi.order_id
  where oi.creator_id = auth.uid() and o.status <> 'pending_payment'
  order by oi.created_at desc;
$$;

-- One definition of the balance maths, shared by the creator and admin views.
create or replace function public._creator_balances(p_creator uuid default null)
returns table (
  creator_id uuid, earned numeric, pending numeric, cod_commission_owed numeric,
  paid_out numeric, collected numeric, available numeric
) language sql stable security definer set search_path = '' as $$
  with e as (
    select oi.creator_id,
      -- Online sales: Krafft holds the money and owes item payout + delivery share.
      coalesce(sum(oi.creator_payout + oi.shipping_share)
        filter (where o.payment_method = 'sslcommerz' and oi.fulfillment_status = 'delivered'), 0) as earned,
      coalesce(sum(oi.creator_payout + oi.shipping_share)
        filter (where o.payment_method = 'sslcommerz' and oi.fulfillment_status in ('processing', 'shipped')), 0) as pending,
      -- Cash on delivery: the creator's courier collected the cash; commission is owed to Krafft.
      coalesce(sum(oi.commission_amount)
        filter (where o.payment_method = 'cod' and oi.fulfillment_status = 'delivered'), 0) as cod_commission_owed
    from public.order_items oi
    join public.orders o on o.id = oi.order_id
    where o.status in ('confirmed', 'completed')
      and (p_creator is null or oi.creator_id = p_creator)
    group by oi.creator_id
  ), p as (
    select po.creator_id,
      coalesce(sum(po.amount) filter (where po.kind = 'payout'), 0) as paid_out,
      coalesce(sum(po.amount) filter (where po.kind = 'collection'), 0) as collected
    from public.payouts po
    where po.status <> 'failed' and (p_creator is null or po.creator_id = p_creator)
    group by po.creator_id
  )
  select cp.user_id,
         coalesce(e.earned, 0), coalesce(e.pending, 0), coalesce(e.cod_commission_owed, 0),
         coalesce(p.paid_out, 0), coalesce(p.collected, 0),
         coalesce(e.earned, 0) - coalesce(e.cod_commission_owed, 0) - coalesce(p.paid_out, 0) + coalesce(p.collected, 0)
  from public.creator_profiles cp
  left join e on e.creator_id = cp.user_id
  left join p on p.creator_id = cp.user_id
  where p_creator is null or cp.user_id = p_creator;
$$;

drop function if exists public.creator_balance(uuid);
create function public.creator_balance(p_creator uuid default null)
returns table (
  earned numeric, pending numeric, cod_commission_owed numeric,
  paid_out numeric, collected numeric, available numeric
) language plpgsql stable security definer set search_path = '' as $$
declare v_creator uuid := coalesce(p_creator, auth.uid());
begin
  if v_creator is null or (v_creator <> auth.uid() and not public.is_admin()) then
    raise exception 'Not allowed.' using errcode = '42501';
  end if;
  return query
    select b.earned, b.pending, b.cod_commission_owed, b.paid_out, b.collected, b.available
    from public._creator_balances(v_creator) b;
end $$;

drop function if exists public.admin_creator_balances();
create function public.admin_creator_balances()
returns table (
  creator_id uuid, earned numeric, pending numeric, cod_commission_owed numeric,
  paid_out numeric, collected numeric, available numeric
) language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'Not allowed.' using errcode = '42501';
  end if;
  return query select * from public._creator_balances(null);
end $$;

-- ---------------------------------------------------------------------------
-- Grants (new and recreated functions are locked down by default)
-- ---------------------------------------------------------------------------
revoke all on function public._creator_balances(uuid) from public, anon, authenticated;
revoke all on function public.mark_refunded(uuid, text) from public, anon;
revoke all on function public.get_creator_order_items() from public, anon;
revoke all on function public.creator_balance(uuid) from public, anon;
revoke all on function public.admin_creator_balances() from public, anon;
grant execute on function public.mark_refunded(uuid, text)    to authenticated;
grant execute on function public.get_creator_order_items()    to authenticated;
grant execute on function public.creator_balance(uuid)        to authenticated;
grant execute on function public.admin_creator_balances()     to authenticated;
