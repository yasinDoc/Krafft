-- The audit trigger function was reachable as /rest/v1/rpc/audit_admin_changes
-- (Supabase advisor 0028/0029). Calling a trigger function directly only errors,
-- but it shouldn't be part of the public API at all. Triggers keep working:
-- Postgres doesn't check EXECUTE when a trigger fires.
revoke all on function public.audit_admin_changes() from public, anon, authenticated;
