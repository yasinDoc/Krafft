-- All creator balances in one query for the admin payouts page
-- (replaces one creator_balance() call per creator). Admin only.
create or replace function public.admin_creator_balances()
returns table (creator_id uuid, earned numeric, pending numeric, paid_out numeric, available numeric)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'Not allowed.' using errcode = '42501';
  end if;
  return query
  with e as (
    select oi.creator_id,
      coalesce(sum(oi.creator_payout) filter (where oi.fulfillment_status = 'delivered'), 0) as earned,
      coalesce(sum(oi.creator_payout) filter (where oi.fulfillment_status in ('processing', 'shipped')), 0) as pending
    from public.order_items oi
    join public.orders o on o.id = oi.order_id
    where o.status in ('confirmed', 'completed')
    group by oi.creator_id
  ), p as (
    select po.creator_id, coalesce(sum(po.amount), 0) as paid_out
    from public.payouts po where po.status <> 'failed'
    group by po.creator_id
  )
  select cp.user_id,
         coalesce(e.earned, 0), coalesce(e.pending, 0), coalesce(p.paid_out, 0),
         coalesce(e.earned, 0) - coalesce(p.paid_out, 0)
  from public.creator_profiles cp
  left join e on e.creator_id = cp.user_id
  left join p on p.creator_id = cp.user_id;
end $$;

revoke all on function public.admin_creator_balances() from public, anon, authenticated;
grant execute on function public.admin_creator_balances() to authenticated;
