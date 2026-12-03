-- Fixes from Supabase's database advisors (security lints).

-- 1. Public views must not run with the owner's rights (lint 0010).
--    Store the reviewer's display name on the review itself, so the public
--    view only needs the reviews table (which is publicly readable).
alter table public.reviews add column if not exists reviewer_name text not null default 'Krafft buyer';

create or replace function public.set_review_author()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  select coalesce(nullif(split_part(p.full_name, ' ', 1), ''), 'Krafft buyer')
    into new.reviewer_name
  from public.profiles p where p.id = new.buyer_id;
  new.reviewer_name := coalesce(new.reviewer_name, 'Krafft buyer');
  return new;
end $$;

create trigger reviews_author before insert on public.reviews
  for each row execute function public.set_review_author();

create or replace function public.protect_review_fields()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.product_id    := old.product_id;
  new.buyer_id      := old.buyer_id;
  new.reviewer_name := old.reviewer_name;
  return new;
end $$;

drop view if exists public.public_reviews;
create view public.public_reviews with (security_invoker = true) as
  select id, product_id, rating, comment, created_at, reviewer_name
  from public.reviews;

drop view if exists public.product_ratings;
create view public.product_ratings with (security_invoker = true) as
  select product_id, round(avg(rating)::numeric, 1) as average, count(*)::int as count
  from public.reviews group by product_id;

grant select on public.public_reviews, public.product_ratings to anon, authenticated;

-- 2. Pin search_path on every remaining function (lint 0011).
alter function public.valid_image_urls(text[]) set search_path = '';
alter function public.set_updated_at() set search_path = '';
alter function public.shipping_fee_for(text, int) set search_path = '';

-- 3. is_public_creator needs no elevated rights: approved shops are already
--    visible to everyone through RLS, so run it as the caller.
alter function public.is_public_creator(uuid) security invoker;

revoke all on function public.set_review_author() from public, anon, authenticated;
