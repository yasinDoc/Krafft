-- Keep profiles.email in step with auth.users when a user confirms a new
-- email address, so order and payout emails go to the right inbox.
create or replace function public.sync_profile_email()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.email is distinct from old.email and new.email is not null then
    update public.profiles set email = new.email where id = new.id;
  end if;
  return new;
end $$;

create trigger on_auth_user_email_changed after update of email on auth.users
  for each row execute function public.sync_profile_email();

revoke all on function public.sync_profile_email() from public, anon, authenticated;
