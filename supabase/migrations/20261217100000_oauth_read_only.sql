-- Tokens issued to an OAuth client (the Claude connector) carry a client_id claim and the same "authenticated" role
-- as the owner's own session, which can also write. Restrictive policies add up with flights_owner: those tokens
-- only read. The app's session has no client_id.
create policy flights_oauth_no_insert on public.flights
  as restrictive for insert to authenticated
  with check (((select auth.jwt()) ->> 'client_id') is null);

create policy flights_oauth_no_update on public.flights
  as restrictive for update to authenticated
  using (((select auth.jwt()) ->> 'client_id') is null) with check (((select auth.jwt()) ->> 'client_id') is null);

create policy flights_oauth_no_delete on public.flights
  as restrictive for delete to authenticated
  using (((select auth.jwt()) ->> 'client_id') is null);
