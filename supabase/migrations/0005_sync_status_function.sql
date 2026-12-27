-- Public aggregate of real-source sync health so the site can show the last
-- successful update timestamp and a freshness warning without exposing the
-- source registry (URLs, error messages) through RLS.
create or replace function public.get_sync_status()
returns table (
  tracked_sources int,
  failing_sources int,
  last_success_at timestamptz,
  last_attempt_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    count(*)::int as tracked_sources,
    count(*) filter (where s.status = 'failing')::int as failing_sources,
    max(s.last_success_at) as last_success_at,
    max(s.last_attempted_at) as last_attempt_at
  from public.source_registry s
  where s.is_active
    and s.permission_status = 'approved'
    and not s.is_demo;
$$;

revoke all on function public.get_sync_status() from public;
grant execute on function public.get_sync_status() to anon, authenticated, service_role;

notify pgrst, 'reload schema';
