-- Same signature: a plan without a flight number or PNR keeps the stored ones (issue #8). Writing the null
-- wiped them, and a flight number lost this way could clash with the unique key and take the mail down.
create or replace function public.apply_flight_plan(p_remove bigint[], p_update jsonb, p_insert jsonb)
returns void
language plpgsql
set search_path = ''
as $$
begin
  delete from public.flights where id = any (p_remove);

  update public.flights f
  set date = (u -> 'values' ->> 'date')::date,
      origin = u -> 'values' ->> 'origin',
      destination = u -> 'values' ->> 'destination',
      airline = u -> 'values' ->> 'airline',
      flight = coalesce(u -> 'values' ->> 'flight', f.flight),
      pnr = coalesce(u -> 'values' ->> 'pnr', f.pnr),
      status = coalesce((u -> 'values' ->> 'status')::public.flight_status, f.status),
      departure_time = coalesce((u -> 'values' ->> 'departure_time')::time, f.departure_time),
      departure_terminal = coalesce(u -> 'values' ->> 'departure_terminal', f.departure_terminal),
      arrival_time = coalesce((u -> 'values' ->> 'arrival_time')::time, f.arrival_time),
      arrival_terminal = coalesce(u -> 'values' ->> 'arrival_terminal', f.arrival_terminal)
  from jsonb_array_elements(p_update) u
  where f.id = (u ->> 'id')::bigint;

  insert into public.flights (date, origin, destination, airline, flight, pnr, departure_time, departure_terminal,
                              arrival_time, arrival_terminal)
  select (i ->> 'date')::date, i ->> 'origin', i ->> 'destination', i ->> 'airline', i ->> 'flight', i ->> 'pnr',
         (i ->> 'departure_time')::time, i ->> 'departure_terminal', (i ->> 'arrival_time')::time, i ->> 'arrival_terminal'
  from jsonb_array_elements(p_insert) i
  on conflict (date, origin, destination, flight) do nothing;
end;
$$;
