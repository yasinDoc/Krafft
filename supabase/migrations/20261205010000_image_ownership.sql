-- =============================================================================
-- Image ownership enforced in the database (docs/PRODUCTION_READINESS.md P1-1)
--
-- The app already checks uploads (src/lib/image-ownership.ts), but creators can
-- write their own rows directly through the API. This trigger requires every NEW
-- image URL to be on our Cloudinary cloud, inside the writer's own folder:
--   https://res.cloudinary.com/<cloud>/image/upload/[v123/]krafft/<kind>/<user id>/<file>
-- Admins, the service role and our own SECURITY DEFINER functions are exempt.
-- =============================================================================

-- Single-row settings table. Readable only through SECURITY DEFINER functions.
create table public.app_settings (
  id                     boolean primary key default true check (id),
  cloudinary_cloud_name  text check (cloudinary_cloud_name ~ '^[A-Za-z0-9_-]{1,64}$'),
  updated_at             timestamptz not null default now()
);
insert into public.app_settings (id) values (true) on conflict do nothing;
alter table public.app_settings enable row level security;
revoke all on public.app_settings from anon, authenticated;

create trigger app_settings_updated_at before update on public.app_settings
  for each row execute function public.set_updated_at();

create or replace function public.is_own_image_url(p_url text, p_kind text, p_user uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select p_url ~ (
    '^https://res\.cloudinary\.com/'
    || coalesce((select s.cloudinary_cloud_name from public.app_settings s where s.id), '[A-Za-z0-9_-]+')
    || '/image/upload/(v[0-9]+/)?krafft/' || p_kind || '/' || p_user::text || '/[A-Za-z0-9_.-]+$'
  );
$$;

create or replace function public.enforce_own_images()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_url text;
begin
  if public.is_privileged() then
    return new;
  end if;

  if tg_table_name = 'products' then
    foreach v_url in array coalesce(new.images, '{}') loop
      -- Only new URLs are checked, so unrelated edits never fail on old images.
      if (tg_op = 'INSERT' or not v_url = any (coalesce(old.images, '{}')))
         and not public.is_own_image_url(v_url, 'products', new.creator_id) then
        raise exception 'Photos must be uploaded through Krafft.' using errcode = '42501';
      end if;
    end loop;
  elsif tg_table_name = 'creator_profiles' then
    if new.avatar_url is not null
       and (tg_op = 'INSERT' or new.avatar_url is distinct from old.avatar_url)
       and not public.is_own_image_url(new.avatar_url, 'shops', new.user_id) then
      raise exception 'Photos must be uploaded through Krafft.' using errcode = '42501';
    end if;
    if new.banner_url is not null
       and (tg_op = 'INSERT' or new.banner_url is distinct from old.banner_url)
       and not public.is_own_image_url(new.banner_url, 'shops', new.user_id) then
      raise exception 'Photos must be uploaded through Krafft.' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;

create trigger products_own_images before insert or update of images on public.products
  for each row execute function public.enforce_own_images();

create trigger creator_profiles_own_images before insert or update of avatar_url, banner_url on public.creator_profiles
  for each row execute function public.enforce_own_images();

revoke all on function public.is_own_image_url(text, text, uuid) from public, anon, authenticated;
grant execute on function public.is_own_image_url(text, text, uuid) to authenticated;
