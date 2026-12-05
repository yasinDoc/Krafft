-- Admin powers require a two-factor (authenticator app) session.
-- Supabase marks such sessions with aal = 'aal2' in the JWT. Without it, an
-- admin account behaves like a normal user everywhere RLS and our SECURITY
-- DEFINER functions call is_admin() — so a stolen password alone can't move
-- money, approve shops or read other people's data.
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
     and exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;
