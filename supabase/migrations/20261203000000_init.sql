-- =============================================================================
-- Krafft — initial schema
--
-- Security model
--   * Clients (anon / authenticated) can only READ through RLS and write the few
--     things they genuinely own (their profile basics, their shop, their products,
--     their reviews).
--   * Everything that touches money — orders, order items, payments, payouts,
--     stock — is written ONLY by SECURITY DEFINER functions below, which do their
--     own authorization and compute prices from the database, never the client.
--   * Privileged columns (role, creator status, commission rate) are protected by
--     triggers so a user cannot promote themselves.
-- =============================================================================

-- gen_random_uuid() is built into Postgres 13+; no extension needed.

-- -----------------------------------------------------------------------------
-- Types
-- -----------------------------------------------------------------------------
create type public.app_role           as enum ('buyer', 'creator', 'admin');
create type public.creator_status     as enum ('pending', 'approved', 'rejected', 'suspended');
create type public.product_category   as enum ('fashion', 'beauty', 'handcraft');
create type public.product_status     as enum ('draft', 'active', 'paused', 'sold_out', 'archived');
create type public.order_status       as enum ('pending_payment', 'confirmed', 'completed', 'cancelled');
create type public.payment_method     as enum ('sslcommerz', 'cod');
create type public.payment_status     as enum ('unpaid', 'paid', 'failed', 'refunded');
create type public.fulfillment_status as enum ('pending', 'processing', 'shipped', 'delivered', 'cancelled');
create type public.payout_method      as enum ('bkash', 'nagad', 'bank_transfer');
create type public.payout_status      as enum ('pending', 'processing', 'completed', 'failed');

-- -----------------------------------------------------------------------------
-- Helpers
-- -----------------------------------------------------------------------------
-- Images must be HTTPS URLs on our Cloudinary account's CDN.
create or replace function public.valid_image_urls(p_urls text[])
returns boolean language sql immutable as $$
  select coalesce(bool_and(u ~ '^https://res\.cloudinary\.com/[-A-Za-z0-9_./%]+$'), true)
  from unnest(p_urls) as u;
$$;

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- -----------------------------------------------------------------------------
-- Profiles (1:1 with auth.users, created by trigger)
-- -----------------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null,
  full_name   text check (char_length(full_name) <= 120),
  phone       text check (phone ~ '^\+?[0-9]{10,15}$'),
  avatar_url  text,
  role        public.app_role not null default 'buyer',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- is_admin(): used by RLS. SECURITY DEFINER so it can read profiles without
-- recursing through profiles' own policies.
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;

-- True when running as the database owner / service role (server code and our
-- own SECURITY DEFINER functions), or as an admin user.
create or replace function public.is_privileged()
returns boolean language sql stable set search_path = '' as $$
  select current_user in ('postgres', 'supabase_admin', 'service_role')
      or coalesce(auth.jwt() ->> 'role', '') = 'service_role'
      or public.is_admin();
$$;

create or replace function public.protect_profile_fields()
returns trigger language plpgsql set search_path = '' as $$
begin
  if not public.is_privileged() then
    new.role  := old.role;
    new.email := old.email;
    new.id    := old.id;
  end if;
  return new;
end $$;

create trigger profiles_protect before update on public.profiles
  for each row execute function public.protect_profile_fields();

-- New auth user -> profile. Role is ALWAYS buyer; never trust signup metadata.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    nullif(left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120), '')
  )
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- Creator profiles (shops)
-- -----------------------------------------------------------------------------
create table public.creator_profiles (
  user_id          uuid primary key references public.profiles (id) on delete cascade,
  shop_name        text not null check (char_length(shop_name) between 2 and 80),
  username         text not null unique
                   check (username ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(username) between 3 and 30),
  bio              text check (char_length(bio) <= 1000),
  location         text check (char_length(location) <= 120),
  avatar_url       text check (public.valid_image_urls(array[avatar_url])),
  banner_url       text check (public.valid_image_urls(array[banner_url])),
  status           public.creator_status not null default 'pending',
  commission_rate  numeric(5,4) not null default 0.12 check (commission_rate between 0 and 0.5),
  review_note      text,
  approved_at      timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index creator_profiles_status_idx on public.creator_profiles (status);

create trigger creator_profiles_updated_at before update on public.creator_profiles
  for each row execute function public.set_updated_at();

create or replace function public.protect_creator_fields()
returns trigger language plpgsql set search_path = '' as $$
begin
  if not public.is_privileged() then
    if tg_op = 'INSERT' then
      new.status          := 'pending';
      new.commission_rate := 0.12;
      new.review_note     := null;
      new.approved_at     := null;
    else
      new.user_id         := old.user_id;
      new.status          := old.status;
      new.commission_rate := old.commission_rate;
      new.review_note     := old.review_note;
      new.approved_at     := old.approved_at;
    end if;
  elsif tg_op = 'UPDATE' and new.status = 'approved' and old.status <> 'approved' then
    new.approved_at := now();
  end if;
  return new;
end $$;

create trigger creator_profiles_protect before insert or update on public.creator_profiles
  for each row execute function public.protect_creator_fields();

-- Becoming a creator upgrades the profile role (never downgrades an admin).
create or replace function public.promote_to_creator()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set role = 'creator'
  where id = new.user_id and role = 'buyer';
  return new;
end $$;

create trigger creator_profiles_promote after insert on public.creator_profiles
  for each row execute function public.promote_to_creator();

-- Payout details are private: owner + admin only. Kept out of creator_profiles,
-- which is publicly readable.
create table public.creator_payout_details (
  creator_id      uuid primary key references public.creator_profiles (user_id) on delete cascade,
  method          public.payout_method not null,
  account_name    text not null check (char_length(account_name) between 2 and 120),
  account_number  text not null check (account_number ~ '^[0-9]{6,24}$'),
  bank_name       text check (char_length(bank_name) <= 120),
  branch_name     text check (char_length(branch_name) <= 120),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  check (method <> 'bank_transfer' or bank_name is not null)
);

create trigger creator_payout_details_updated_at before update on public.creator_payout_details
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Products
-- -----------------------------------------------------------------------------
create table public.products (
  id           uuid primary key default gen_random_uuid(),
  creator_id   uuid not null references public.creator_profiles (user_id) on delete cascade,
  title        text not null check (char_length(title) between 3 and 140),
  description  text check (char_length(description) <= 5000),
  price        numeric(12,2) not null check (price >= 10 and price <= 1000000),
  category     public.product_category not null,
  images       text[] not null default '{}'
               check (cardinality(images) <= 8 and public.valid_image_urls(images)),
  stock        integer not null default 0 check (stock >= 0 and stock <= 100000),
  status       public.product_status not null default 'draft',
  search       tsvector generated always as (
                 setweight(to_tsvector('simple', coalesce(title, '')), 'A') ||
                 setweight(to_tsvector('simple', coalesce(description, '')), 'B')
               ) stored,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index products_creator_idx  on public.products (creator_id);
create index products_listing_idx  on public.products (status, category, created_at desc);
create index products_search_idx   on public.products using gin (search);

create trigger products_updated_at before update on public.products
  for each row execute function public.set_updated_at();

create or replace function public.protect_product_fields()
returns trigger language plpgsql set search_path = '' as $$
begin
  if not public.is_privileged() then
    if tg_op = 'UPDATE' then
      new.creator_id := old.creator_id;
      -- an admin-archived product cannot be revived by its creator
      if old.status = 'archived' and new.status <> 'archived' then
        raise exception 'This product was archived by Krafft and cannot be relisted.'
          using errcode = '42501';
      end if;
    end if;
    -- creators can't publish a listing without photos
    if new.status = 'active' and cardinality(new.images) = 0 then
      raise exception 'Add at least one photo before publishing.' using errcode = '22023';
    end if;
  end if;
  if new.stock = 0 and new.status = 'active' then
    new.status := 'sold_out';
  elsif new.stock > 0 and new.status = 'sold_out' then
    new.status := 'active';
  end if;
  return new;
end $$;

create trigger products_protect before insert or update on public.products
  for each row execute function public.protect_product_fields();

-- Publicly visible = active product of an approved shop.
create or replace function public.is_public_creator(p_creator uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.creator_profiles where user_id = p_creator and status = 'approved'
  );
$$;

-- -----------------------------------------------------------------------------
-- Orders
-- -----------------------------------------------------------------------------
create sequence public.order_number_seq start 100001;

create table public.orders (
  id              uuid primary key default gen_random_uuid(),
  order_number    text not null unique default ('KR-' || nextval('public.order_number_seq')),
  buyer_id        uuid not null references public.profiles (id) on delete restrict,
  status          public.order_status not null,
  payment_method  public.payment_method not null,
  payment_status  public.payment_status not null default 'unpaid',
  subtotal        numeric(12,2) not null check (subtotal >= 0),
  shipping_fee    numeric(12,2) not null check (shipping_fee >= 0),
  total           numeric(12,2) not null check (total = subtotal + shipping_fee),
  shipping_name     text not null,
  shipping_phone    text not null,
  shipping_address  text not null,
  shipping_city     text not null,
  shipping_area     text not null check (shipping_area in ('inside_dhaka', 'outside_dhaka')),
  notes           text,
  paid_at         timestamptz,
  cancelled_at    timestamptz,
  expires_at      timestamptz,
  confirmation_sent_at timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index orders_buyer_idx   on public.orders (buyer_id, created_at desc);
create index orders_status_idx  on public.orders (status, created_at desc);
create index orders_expiry_idx  on public.orders (expires_at) where status = 'pending_payment';

create trigger orders_updated_at before update on public.orders
  for each row execute function public.set_updated_at();

create table public.order_items (
  id                  uuid primary key default gen_random_uuid(),
  order_id            uuid not null references public.orders (id) on delete cascade,
  product_id          uuid references public.products (id) on delete set null,
  creator_id          uuid not null references public.creator_profiles (user_id) on delete restrict,
  product_title       text not null,
  product_image       text,
  quantity            integer not null check (quantity between 1 and 20),
  unit_price          numeric(12,2) not null check (unit_price > 0),
  subtotal            numeric(12,2) not null check (subtotal = unit_price * quantity),
  commission_rate     numeric(5,4) not null,
  commission_amount   numeric(12,2) not null,
  creator_payout      numeric(12,2) not null check (creator_payout = subtotal - commission_amount),
  fulfillment_status  public.fulfillment_status not null default 'pending',
  courier             text check (char_length(courier) <= 60),
  tracking_number     text check (char_length(tracking_number) <= 80),
  shipped_at          timestamptz,
  delivered_at        timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index order_items_order_idx    on public.order_items (order_id);
create index order_items_creator_idx  on public.order_items (creator_id, created_at desc);
create index order_items_product_idx  on public.order_items (product_id);

create trigger order_items_updated_at before update on public.order_items
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Payments (gateway transactions) — server only
-- -----------------------------------------------------------------------------
create table public.payments (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null references public.orders (id) on delete cascade,
  provider     text not null default 'sslcommerz',
  tran_id      text not null unique,
  val_id       text unique,
  amount       numeric(12,2) not null,
  currency     text not null default 'BDT',
  status       public.payment_status not null default 'unpaid',
  card_type    text,
  raw          jsonb,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index payments_order_idx on public.payments (order_id);

create trigger payments_updated_at before update on public.payments
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Reviews — only for delivered purchases
-- -----------------------------------------------------------------------------
create table public.reviews (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references public.products (id) on delete cascade,
  buyer_id    uuid not null references public.profiles (id) on delete cascade,
  rating      smallint not null check (rating between 1 and 5),
  comment     text check (char_length(comment) <= 2000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (product_id, buyer_id)
);

create index reviews_product_idx on public.reviews (product_id, created_at desc);

create trigger reviews_updated_at before update on public.reviews
  for each row execute function public.set_updated_at();

create or replace function public.has_delivered_purchase(p_product uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.order_items oi
    join public.orders o on o.id = oi.order_id
    where oi.product_id = p_product
      and o.buyer_id = auth.uid()
      and oi.fulfillment_status = 'delivered'
  );
$$;

create or replace function public.protect_review_fields()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.product_id := old.product_id;
  new.buyer_id   := old.buyer_id;
  return new;
end $$;

create trigger reviews_protect before update on public.reviews
  for each row execute function public.protect_review_fields();

-- -----------------------------------------------------------------------------
-- Payouts — admin only writes
-- -----------------------------------------------------------------------------
create table public.payouts (
  id           uuid primary key default gen_random_uuid(),
  creator_id   uuid not null references public.creator_profiles (user_id) on delete restrict,
  amount       numeric(12,2) not null check (amount > 0),
  method       public.payout_method not null,
  reference    text check (char_length(reference) <= 120),
  note         text check (char_length(note) <= 500),
  status       public.payout_status not null default 'completed',
  created_by   uuid references public.profiles (id),
  paid_at      timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index payouts_creator_idx on public.payouts (creator_id, created_at desc);

create trigger payouts_updated_at before update on public.payouts
  for each row execute function public.set_updated_at();

-- =============================================================================
-- Row Level Security
-- =============================================================================
alter table public.profiles               enable row level security;
alter table public.creator_profiles       enable row level security;
alter table public.creator_payout_details enable row level security;
alter table public.products               enable row level security;
alter table public.orders                 enable row level security;
alter table public.order_items            enable row level security;
alter table public.payments               enable row level security;
alter table public.reviews                enable row level security;
alter table public.payouts                enable row level security;

-- profiles: see/update yourself; admins see all. No client inserts (trigger does it).
create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.is_admin());
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid()) or public.is_admin())
  with check (id = (select auth.uid()) or public.is_admin());

-- creator_profiles: approved shops are public; owner and admin see their own.
create policy creators_select on public.creator_profiles for select to anon, authenticated
  using (status = 'approved' or user_id = (select auth.uid()) or public.is_admin());
create policy creators_insert on public.creator_profiles for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy creators_update on public.creator_profiles for update to authenticated
  using (user_id = (select auth.uid()) or public.is_admin())
  with check (user_id = (select auth.uid()) or public.is_admin());

-- payout details: owner + admin only.
create policy payout_details_owner on public.creator_payout_details for all to authenticated
  using (creator_id = (select auth.uid()) or public.is_admin())
  with check (creator_id = (select auth.uid()) or public.is_admin());

-- products
create policy products_select on public.products for select to anon, authenticated
  using (
    (status in ('active', 'sold_out') and public.is_public_creator(creator_id))
    or creator_id = (select auth.uid())
    or public.is_admin()
  );
create policy products_insert on public.products for insert to authenticated
  with check (creator_id = (select auth.uid()));
create policy products_update on public.products for update to authenticated
  using (creator_id = (select auth.uid()) or public.is_admin())
  with check (creator_id = (select auth.uid()) or public.is_admin());
-- Products are never hard-deleted by creators (order history references them);
-- they archive instead. Admins may delete.
create policy products_delete on public.products for delete to authenticated
  using (public.is_admin());

-- orders / order_items: read-only for buyers (own) and admins. Creators read
-- their items via get_creator_order_items(). All writes go through functions.
create policy orders_select on public.orders for select to authenticated
  using (buyer_id = (select auth.uid()) or public.is_admin());

create policy order_items_select on public.order_items for select to authenticated
  using (
    creator_id = (select auth.uid())
    or public.is_admin()
    or exists (select 1 from public.orders o where o.id = order_id and o.buyer_id = (select auth.uid()))
  );

-- payments: admin read only.
create policy payments_select on public.payments for select to authenticated
  using (public.is_admin());

-- reviews
create policy reviews_select on public.reviews for select to anon, authenticated using (true);
create policy reviews_insert on public.reviews for insert to authenticated
  with check (buyer_id = (select auth.uid()) and public.has_delivered_purchase(product_id));
create policy reviews_update on public.reviews for update to authenticated
  using (buyer_id = (select auth.uid())) with check (buyer_id = (select auth.uid()));
create policy reviews_delete on public.reviews for delete to authenticated
  using (buyer_id = (select auth.uid()) or public.is_admin());

-- payouts: creator reads own, admin manages.
create policy payouts_select on public.payouts for select to authenticated
  using (creator_id = (select auth.uid()) or public.is_admin());
create policy payouts_admin_insert on public.payouts for insert to authenticated
  with check (public.is_admin());
create policy payouts_admin_update on public.payouts for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Reviewer names are needed publicly; expose only the display name.
create or replace view public.public_reviews with (security_invoker = false) as
  select r.id, r.product_id, r.rating, r.comment, r.created_at,
         coalesce(split_part(p.full_name, ' ', 1), 'Krafft buyer') as reviewer_name
  from public.reviews r
  join public.profiles p on p.id = r.buyer_id;

-- Aggregate rating per product (public).
create or replace view public.product_ratings with (security_invoker = false) as
  select product_id, round(avg(rating)::numeric, 1) as average, count(*)::int as count
  from public.reviews group by product_id;

-- =============================================================================
-- Business logic (SECURITY DEFINER — the only way money moves)
-- =============================================================================

-- Shipping: one parcel per shop. Must match src/lib/pricing.ts.
create or replace function public.shipping_fee_for(p_area text, p_parcels int)
returns numeric language sql immutable as $$
  select (case p_area when 'inside_dhaka' then 70 else 130 end)::numeric * greatest(p_parcels, 0);
$$;

-- place_order
--   p_items: [{"product_id": uuid, "quantity": int}, ...]
--   p_shipping: {"name","phone","address","city","area","notes"}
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

  -- Abuse guard: max 5 unpaid orders per buyer per hour.
  select count(*) into v_recent from public.orders
  where buyer_id = v_buyer and status = 'pending_payment' and created_at > now() - interval '1 hour';
  if v_recent >= 5 then
    raise exception 'Too many unpaid orders. Please complete or cancel one first.' using errcode = '53400';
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

  insert into public.order_items (
    order_id, product_id, creator_id, product_title, product_image, quantity,
    unit_price, subtotal, commission_rate, commission_amount, creator_payout,
    fulfillment_status
  )
  select v_order.id, p.id, p.creator_id, p.title, p.images[1], c.quantity,
         p.price, p.price * c.quantity, cp.commission_rate,
         round(p.price * c.quantity * cp.commission_rate, 2),
         p.price * c.quantity - round(p.price * c.quantity * cp.commission_rate, 2),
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

-- Internal: release reserved stock and cancel. Not callable by clients.
create or replace function public._cancel_order(p_order uuid, p_payment_status public.payment_status default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.products p
  set stock  = p.stock + oi.quantity,
      status = case when p.status = 'sold_out' then 'active'::public.product_status else p.status end
  from public.order_items oi
  where oi.order_id = p_order and oi.product_id = p.id and oi.fulfillment_status <> 'cancelled';

  update public.order_items set fulfillment_status = 'cancelled' where order_id = p_order;
  update public.orders
  set status = 'cancelled', cancelled_at = now(),
      payment_status = coalesce(p_payment_status, payment_status)
  where id = p_order;
end $$;

-- Buyer cancels own order while nothing has shipped. Paid orders need admin
-- (refund) — buyers can only cancel unpaid ones.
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
  perform public._cancel_order(p_order, case when v.payment_status = 'paid' then 'refunded'::public.payment_status end);
end $$;

-- Payment gateway: record the transaction we are about to start. Server only.
create or replace function public.start_payment(p_order uuid, p_tran_id text)
returns public.orders language plpgsql security definer set search_path = '' as $$
declare v public.orders;
begin
  select * into v from public.orders where id = p_order for update;
  if v.id is null or v.status <> 'pending_payment' or v.payment_method <> 'sslcommerz' then
    raise exception 'Order is not awaiting payment.' using errcode = '22023';
  end if;
  insert into public.payments (order_id, tran_id, amount) values (p_order, p_tran_id, v.total);
  update public.orders set expires_at = greatest(expires_at, now() + interval '30 minutes') where id = p_order;
  return v;
end $$;

-- Payment gateway: validated success. Idempotent. Server only.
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
    -- Paid after expiry: keep it cancelled, flag for refund by admin.
    update public.orders set payment_status = 'paid', paid_at = now(),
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

-- Payment gateway: failure / cancel. Server only.
create or replace function public.fail_payment(p_tran_id text, p_raw jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare v_pay public.payments;
begin
  select * into v_pay from public.payments where tran_id = p_tran_id for update;
  if v_pay.id is null or v_pay.status = 'paid' then return; end if;
  update public.payments set status = 'failed', raw = p_raw where id = v_pay.id;
  -- Order stays pending_payment until expiry so the buyer can retry.
end $$;

-- Cron: cancel unpaid online orders past their expiry and release stock.
create or replace function public.expire_stale_orders()
returns int language plpgsql security definer set search_path = '' as $$
declare r record; n int := 0;
begin
  for r in
    select id from public.orders
    where status = 'pending_payment' and expires_at < now()
    for update skip locked
  loop
    perform public._cancel_order(r.id, 'failed');
    n := n + 1;
  end loop;
  return n;
end $$;

-- Creator / admin: move an item through fulfilment.
create or replace function public.update_fulfillment(
  p_item uuid, p_status public.fulfillment_status, p_courier text default null, p_tracking text default null
) returns public.order_items language plpgsql security definer set search_path = '' as $$
declare
  v_item  public.order_items;
  v_order public.orders;
  v_admin boolean := public.is_admin();
begin
  select * into v_item from public.order_items where id = p_item for update;
  if v_item.id is null or (v_item.creator_id <> auth.uid() and not v_admin) then
    raise exception 'Order item not found.' using errcode = 'P0002';
  end if;
  select * into v_order from public.orders where id = v_item.order_id for update;

  if v_order.status not in ('confirmed') then
    raise exception 'This order is not ready for fulfilment.' using errcode = '22023';
  end if;

  if not (
       (v_item.fulfillment_status = 'processing' and p_status = 'shipped')
    or (v_item.fulfillment_status = 'shipped'    and p_status = 'delivered')
    or (v_admin and p_status = 'delivered' and v_item.fulfillment_status = 'processing')
  ) then
    raise exception 'Cannot move from % to %.', v_item.fulfillment_status, p_status using errcode = '22023';
  end if;

  if p_status = 'shipped' and coalesce(trim(p_courier), '') = '' then
    raise exception 'Courier is required when marking as shipped.' using errcode = '22023';
  end if;

  update public.order_items
  set fulfillment_status = p_status,
      courier         = coalesce(nullif(trim(p_courier), ''), courier),
      tracking_number = coalesce(nullif(trim(p_tracking), ''), tracking_number),
      shipped_at      = case when p_status = 'shipped' then now() else shipped_at end,
      delivered_at    = case when p_status = 'delivered' then now() else delivered_at end
  where id = p_item returning * into v_item;

  -- All items delivered -> order complete. COD money is collected on delivery.
  if not exists (
    select 1 from public.order_items
    where order_id = v_order.id and fulfillment_status not in ('delivered', 'cancelled')
  ) then
    update public.orders
    set status = 'completed',
        payment_status = case when payment_method = 'cod' then 'paid'::public.payment_status else payment_status end,
        paid_at = coalesce(paid_at, now())
    where id = v_order.id;
  end if;

  return v_item;
end $$;

-- Creator's incoming orders with shipping info (only once confirmed).
create or replace function public.get_creator_order_items()
returns table (
  item_id uuid, order_id uuid, order_number text, order_status public.order_status,
  payment_method public.payment_method, payment_status public.payment_status,
  product_id uuid, product_title text, product_image text, quantity int,
  unit_price numeric, subtotal numeric, creator_payout numeric,
  fulfillment_status public.fulfillment_status, courier text, tracking_number text,
  shipping_name text, shipping_phone text, shipping_address text, shipping_city text,
  created_at timestamptz, shipped_at timestamptz, delivered_at timestamptz
) language sql stable security definer set search_path = '' as $$
  select oi.id, o.id, o.order_number, o.status, o.payment_method, o.payment_status,
         oi.product_id, oi.product_title, oi.product_image, oi.quantity,
         oi.unit_price, oi.subtotal, oi.creator_payout,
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

-- Creator balance: earned on delivered items, minus payouts not failed.
create or replace function public.creator_balance(p_creator uuid default null)
returns table (earned numeric, pending numeric, paid_out numeric, available numeric)
language plpgsql stable security definer set search_path = '' as $$
declare v_creator uuid := coalesce(p_creator, auth.uid());
begin
  if v_creator <> auth.uid() and not public.is_admin() then
    raise exception 'Not allowed.' using errcode = '42501';
  end if;
  return query
  with e as (
    select
      coalesce(sum(oi.creator_payout) filter (where oi.fulfillment_status = 'delivered'), 0) as earned,
      coalesce(sum(oi.creator_payout) filter (where oi.fulfillment_status in ('processing', 'shipped')), 0) as pending
    from public.order_items oi
    join public.orders o on o.id = oi.order_id
    where oi.creator_id = v_creator and o.status in ('confirmed', 'completed')
  ), p as (
    select coalesce(sum(amount), 0) as paid_out
    from public.payouts where creator_id = v_creator and status <> 'failed'
  )
  select e.earned, e.pending, p.paid_out, e.earned - p.paid_out from e, p;
end $$;

-- =============================================================================
-- Grants. Lock down by default, then open only what clients may call.
-- =============================================================================
revoke all on all functions in schema public from public, anon, authenticated;
revoke insert, update, delete on public.orders, public.order_items, public.payments from anon, authenticated;
revoke insert, update, delete on public.payouts from anon;
revoke all on public.creator_payout_details from anon;

grant usage on schema public to anon, authenticated;
grant select on public.public_reviews, public.product_ratings to anon, authenticated;

-- RLS helpers must be executable by the roles whose queries evaluate them.
grant execute on function public.is_admin()                     to anon, authenticated;
grant execute on function public.is_privileged()                to anon, authenticated;
grant execute on function public.is_public_creator(uuid)        to anon, authenticated;
grant execute on function public.valid_image_urls(text[])       to anon, authenticated;
grant execute on function public.has_delivered_purchase(uuid)   to authenticated;
grant execute on function public.shipping_fee_for(text, int)    to anon, authenticated;

-- Client-callable business functions.
grant execute on function public.place_order(jsonb, jsonb, public.payment_method) to authenticated;
grant execute on function public.cancel_order(uuid)                               to authenticated;
grant execute on function public.update_fulfillment(uuid, public.fulfillment_status, text, text) to authenticated;
grant execute on function public.get_creator_order_items()                        to authenticated;
grant execute on function public.creator_balance(uuid)                            to authenticated;

-- Server-only (service role): start_payment, confirm_payment, fail_payment,
-- expire_stale_orders, _cancel_order. Trigger functions need no grants.
grant execute on function public.start_payment(uuid, text)                          to service_role;
grant execute on function public.confirm_payment(text, text, numeric, text, jsonb)  to service_role;
grant execute on function public.fail_payment(text, jsonb)                          to service_role;
grant execute on function public.expire_stale_orders()                              to service_role;

-- Future functions are not executable by clients unless granted explicitly.
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
