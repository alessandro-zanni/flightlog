-- New departure time announced by a delay notice (Ryanair), local to the origin airport. departure_time stays the
-- scheduled one: check-in and gate still close on it. Earlier than the scheduled time = after midnight.
-- Written only by the mail import (secret key): no update grant for authenticated.
alter table public.flights add column departure_estimated_time time;

-- Same as before, and the delay goes too: another day, route or number is another departure.
create or replace function public.reset_flight_gates()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (new.date, new.origin, new.destination, new.flight) is distinct from (old.date, old.origin, old.destination, old.flight) then
    new.departure_gate := null;
    new.arrival_gate := null;
    new.departure_checked_at := null;
    new.departure_estimated_time := null;
  end if;
  return new;
end;
$$;
