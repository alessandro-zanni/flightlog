-- "authenticated" was trusted as the owner because signup is closed: a dashboard slip (signup or
-- anonymous sign-in turned on) would have opened every flight. The owner is the first user ever
-- created, so the policy needs no per-environment uuid and any later account sees nothing.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create function private.is_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) = (select id from auth.users order by created_at limit 1);
$$;

-- Policies run as the caller, so authenticated keeps execute; nobody else needs it.
revoke execute on function private.is_owner() from public, anon;
grant execute on function private.is_owner() to authenticated;

drop policy flights_owner on public.flights;
create policy flights_owner on public.flights
  for all to authenticated
  using ((select private.is_owner())) with check ((select private.is_owner()));
