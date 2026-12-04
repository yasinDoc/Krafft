-- =============================================================================
-- Admin audit log (P2-4) and self-service account deletion (P2-5)
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Audit log: written by triggers, so every admin change is recorded no matter
-- which code path made it. Admins can read; nobody can edit or delete.
-- ---------------------------------------------------------------------------
create table public.admin_events (
  id          bigint generated always as identity primary key,
  actor_id    uuid references public.profiles (id) on delete set null,
  action      text not null,
  entity      text not null,
  entity_id   text not null,
  details     jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
create index admin_events_created_idx on public.admin_events (created_at desc);
create index admin_events_entity_idx on public.admin_events (entity, entity_id);

alter table public.admin_events enable row level security;
create policy admin_events_select on public.admin_events for select to authenticated using (public.is_admin());
revoke insert, update, delete on public.admin_events from anon, authenticated;

create or replace function public._log_admin_event(p_action text, p_entity text, p_entity_id text, p_details jsonb)
returns void language sql security definer set search_path = '' as $$
  insert into public.admin_events (actor_id, action, entity, entity_id, details)
  values (auth.uid(), p_action, p_entity, p_entity_id, coalesce(p_details, '{}'::jsonb));
$$;

create or replace function public.audit_admin_changes()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  -- Only changes made by a signed-in admin are audited (not system jobs).
  if auth.uid() is null or not public.is_admin() then
    return new;
  end if;

  if tg_table_name = 'creator_profiles' then
    if new.status is distinct from old.status or new.commission_rate is distinct from old.commission_rate then
      perform public._log_admin_event('shop.review', 'creator_profile', new.user_id::text, jsonb_build_object(
        'shop', new.username, 'status_from', old.status, 'status_to', new.status,
        'commission_from', old.commission_rate, 'commission_to', new.commission_rate, 'note', new.review_note));
    end if;
  elsif tg_table_name = 'products' then
    if new.status is distinct from old.status and new.creator_id <> auth.uid() then
      perform public._log_admin_event('product.status', 'product', new.id::text, jsonb_build_object(
        'title', new.title, 'from', old.status, 'to', new.status));
    end if;
  elsif tg_table_name = 'orders' then
    if new.status = 'cancelled' and old.status <> 'cancelled' and new.buyer_id <> auth.uid() then
      perform public._log_admin_event('order.cancel', 'order', new.id::text, jsonb_build_object(
        'order_number', new.order_number, 'payment_status', old.payment_status, 'total', new.total));
    end if;
    if new.refunded_at is not null and old.refunded_at is null then
      perform public._log_admin_event('order.refunded', 'order', new.id::text, jsonb_build_object(
        'order_number', new.order_number, 'reference', new.refund_reference, 'total', new.total));
    end if;
  elsif tg_table_name = 'order_items' then
    if new.fulfillment_status is distinct from old.fulfillment_status and new.creator_id <> auth.uid() then
      perform public._log_admin_event('item.fulfillment', 'order_item', new.id::text, jsonb_build_object(
        'product', new.product_title, 'from', old.fulfillment_status, 'to', new.fulfillment_status));
    end if;
  elsif tg_table_name = 'payouts' then
    perform public._log_admin_event('payout.' || new.kind, 'payout', new.id::text, jsonb_build_object(
      'creator_id', new.creator_id, 'amount', new.amount, 'method', new.method, 'reference', new.reference));
  end if;
  return new;
end $$;

create trigger creator_profiles_audit after update on public.creator_profiles
  for each row execute function public.audit_admin_changes();
create trigger products_audit after update on public.products
  for each row execute function public.audit_admin_changes();
create trigger orders_audit after update on public.orders
  for each row execute function public.audit_admin_changes();
create trigger order_items_audit after update on public.order_items
  for each row execute function public.audit_admin_changes();
create trigger payouts_audit after insert on public.payouts
  for each row execute function public.audit_admin_changes();

-- Reviews: buyers may edit rating/comment only; system functions (account
-- deletion) may scrub the display name.
create or replace function public.protect_review_fields()
returns trigger language plpgsql set search_path = '' as $$
begin
  if not public.is_privileged() then
    new.product_id    := old.product_id;
    new.buyer_id      := old.buyer_id;
    new.reviewer_name := old.reviewer_name;
  end if;
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Account deletion. Scrubs personal data and closes the user's open business;
-- the server then soft-deletes the auth user. Order history is kept (accounting
-- and the other party's records) but no longer identifies the person.
-- ---------------------------------------------------------------------------
create or replace function public.prepare_account_deletion()
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_bal  numeric;
  r      record;
begin
  if v_user is null then
    raise exception 'Please sign in.' using errcode = '28000';
  end if;

  -- Paid orders still in progress need a refund or delivery first.
  if exists (
    select 1 from public.orders
    where buyer_id = v_user and payment_status = 'paid' and status = 'confirmed'
  ) then
    raise exception 'You have a paid order in progress. Please wait for it to arrive, or contact support to cancel and refund it first.'
      using errcode = '22023';
  end if;

  -- Creators: nothing in flight, and the balance must be settled.
  if exists (select 1 from public.creator_profiles where user_id = v_user) then
    if exists (
      select 1 from public.order_items oi join public.orders o on o.id = oi.order_id
      where oi.creator_id = v_user and oi.fulfillment_status in ('pending', 'processing', 'shipped')
        and o.status in ('pending_payment', 'confirmed')
    ) then
      raise exception 'You still have orders to ship. Please complete them before deleting your account.'
        using errcode = '22023';
    end if;
    select b.available into v_bal from public._creator_balances(v_user) b;
    if coalesce(v_bal, 0) <> 0 then
      raise exception 'Your shop balance is not settled yet. Please contact support so we can settle it first.'
        using errcode = '22023';
    end if;
  end if;

  -- Cancel unpaid / cash-on-delivery orders that have not shipped yet.
  for r in
    select o.id from public.orders o
    where o.buyer_id = v_user and o.status in ('pending_payment', 'confirmed') and o.payment_status <> 'paid'
      and not exists (
        select 1 from public.order_items oi
        where oi.order_id = o.id and oi.fulfillment_status in ('shipped', 'delivered')
      )
    for update
  loop
    perform public._cancel_order(r.id);
  end loop;

  -- Close the shop.
  update public.products set status = 'archived' where creator_id = v_user and status <> 'archived';
  update public.creator_profiles
  set status = 'suspended', review_note = 'Account deleted by owner.',
      bio = null, location = null, avatar_url = null, banner_url = null
  where user_id = v_user;
  delete from public.creator_payout_details where creator_id = v_user;

  -- Scrub personal data.
  update public.reviews set reviewer_name = 'Krafft buyer' where buyer_id = v_user;
  update public.profiles
  set full_name = null, phone = null, avatar_url = null,
      email = 'deleted+' || v_user::text || '@deleted.invalid'
  where id = v_user;
end $$;

revoke all on function public._log_admin_event(text, text, text, jsonb) from public, anon, authenticated;
revoke all on function public.prepare_account_deletion() from public, anon;
grant execute on function public.prepare_account_deletion() to authenticated;
