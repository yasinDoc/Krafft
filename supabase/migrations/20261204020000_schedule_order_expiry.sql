-- Expire unpaid online orders every 5 minutes inside the database (pg_cron),
-- so stock is released on time regardless of the hosting plan. Vercel's daily
-- cron (/api/cron/expire-orders) remains as a backup.
-- Guarded so environments without pg_cron (local tests) skip it.
do $outer$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    execute 'create extension if not exists pg_cron';
    if exists (select 1 from cron.job where jobname = 'krafft-expire-unpaid-orders') then
      perform cron.unschedule('krafft-expire-unpaid-orders');
    end if;
    perform cron.schedule('krafft-expire-unpaid-orders', '*/5 * * * *', 'select public.expire_stale_orders()');
  end if;
end
$outer$;
