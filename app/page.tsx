import Link from "next/link";
import { signOut } from "@/app/actions";
import { Chevron, Plane, Plate, Plus, Route, RouteLine } from "@/components/pictograms";
import { routeKey, WorldMap } from "@/components/world-map";
import { refreshDepartures } from "@/lib/departure";
import { active, airports, counts, FLIGHT_COLUMNS, filterFlights, stats, type Flight, type FlightFilter } from "@/lib/flights";
import { daysBetween, getI18n, today } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";

// Reads the session on every request: blocking on the server is fine for a personal app.
export const instant = false;

const city = (code: string) => airports[code]?.city || code;

// Hovering or focusing a row lights its route on the map and dims the rest: pure CSS, one rule per route.
function routeHighlightCss(flights: Flight[]) {
  const keys = [...new Set(flights.map(routeKey))];
  const lit = (k: string) => `main:has([data-row="${k}"]:is(:hover,:focus-visible)) [data-route="${k}"]`;
  return [
    `main:has([data-row]:is(:hover,:focus-visible)) [data-route]{stroke-opacity:.2}`,
    ...keys.map((k) => `${lit(k)}{stroke-opacity:1;stroke-width:5}`),
  ].join("\n");
}

const label = "mb-1.5 block text-sm font-medium text-muted";
const hm = (time?: string | null) => time?.slice(0, 5);

export default async function Home({ searchParams }: Readonly<PageProps<"/">>) {
  const params = await searchParams;
  const filter = Object.fromEntries(
    ["year", "airline", "when", "q"].map((k) => [k, typeof params[k] === "string" ? params[k] : ""]),
  ) as Required<FlightFilter>;
  const filtered = Object.values(filter).some(Boolean);
  const { t, number, date, inDays } = await getI18n();
  const supabase = await createClient();
  const { data: rows, error } = await supabase.from("flights").select(FLIGHT_COLUMNS).order("date", { ascending: false });
  if (error) throw new Error(error.message);
  const data = await refreshDepartures(supabase, rows);
  const now = today();
  // The band shows the real next flight; map, figures and list follow the filters.
  // The band only shows up in the week before departure, counted in calendar days like its label.
  const nextFlight = data.findLast((f) => f.date >= now && active(f));
  const next = nextFlight && daysBetween(now, nextFlight.date) <= 7 ? nextFlight : undefined;
  const flights = filterFlights(data, filter, now);
  const upcoming = flights.filter((f) => f.date >= now).reverse();
  const past = flights.filter((f) => f.date < now);
  // Booked flights stay in the list but join figures and map only once checked in or flown.
  const counted = flights.filter((f) => counts(f, now));
  const yearOptions = [...new Set(data.map((f) => f.date.slice(0, 4)))];
  const airlineOptions = [...new Set(data.map((f) => f.airline))].sort((a, b) => a.localeCompare(b));
  const s = stats(counted);
  const figures: [number, string][] = [
    [s.flights, t.flights],
    [s.km, t.km],
    [s.hours, t.hours],
    [s.airports, t.airports],
    [s.countries, t.countries],
    [s.airlines, t.airlines],
  ];
  const years = Map.groupBy(past, (f) => f.date.slice(0, 4));

  const badge = (f: Flight) => (
    <span
      className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
        active(f) ? "bg-leaf-soft text-leaf-deep" : "bg-alert-soft text-alert"
      }`}
    >
      {t[f.status ?? "booked"]}
    </span>
  );

  const row = (f: Flight & { id: number }, upcomingRow: boolean) => (
    <li key={f.id}>
      <Link
        href={`/flights/${f.id}`}
        data-row={routeKey(f)}
        className="grid grid-cols-[4.5rem_1fr_auto] items-center gap-x-4 px-5 py-3.5 transition-colors hover:bg-leaf-soft/70 focus-visible:bg-leaf-soft/70 focus-visible:outline-offset-[-2px] sm:grid-cols-[5rem_1fr_7rem_5rem_6rem]"
      >
        {/* Fixed columns: date, route, airline, then flight number and PNR on wider screens. */}
        <span className="text-sm text-muted">
          {date(f.date, { day: "numeric", month: "short" })}
          {(upcomingRow || !active(f)) && <span className="block">{badge(f)}</span>}
        </span>
        <span className="min-w-0">
          <span className={`block text-lg font-semibold ${active(f) ? "" : "text-muted line-through"}`}>
            <Route from={f.from} to={f.to} sep={t.routeTo} />
          </span>
          <span className="block truncate text-sm text-muted">
            <Route from={city(f.from)} to={city(f.to)} sep={t.routeTo} />
          </span>
        </span>
        <span className="text-right text-sm sm:text-left">{f.airline}</span>
        <span className="hidden text-sm text-muted sm:block">{f.flight}</span>
        <span className="hidden text-sm font-medium tracking-wide sm:block">{upcomingRow ? f.pnr : ""}</span>
      </Link>
    </li>
  );

  const group = (title: string, list: (Flight & { id: number })[], upcomingRow: boolean, tone = "") => (
    <section key={title} className="card overflow-hidden">
      <h2 className={`px-5 pt-4 pb-1 text-xl font-semibold ${tone}`}>{title}</h2>
      <ul className="divide-y divide-line">{list.map((f) => row(f, upcomingRow))}</ul>
    </section>
  );

  // Ticket cells: whatever is known about the next departure.
  const ticket = next && [
    [t.date, date(next.date, { weekday: "short", day: "numeric", month: "short" })],
    [t.departureTime, hm(next.time)],
    [t.gate, next.gate],
  ].filter((c): c is [string, string] => !!c[1]);

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-4 px-4 pb-4 sm:gap-5 sm:px-6">
      <style>{routeHighlightCss(flights)}</style>
      <header className="flex h-16 items-center justify-between gap-4 pt-[env(safe-area-inset-top)]">
        <span className="flex items-center gap-2.5 text-xl font-semibold">
          <Plate className="size-9">
            <Plane className="size-5" />
          </Plate>
          Flightlog
        </span>
        <Link
          href="/flights/new"
          className="flex shrink-0 items-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-ink/85"
        >
          <Plus className="size-4" />
          {t.add}
        </Link>
      </header>

      {next && ticket && (
        <Link href={`/flights/${next.id}`} className="card block p-5 transition-shadow hover:shadow-[0_28px_56px_-28px_rgb(92_64_52/0.4)] sm:p-7">
          <span className="flex items-center justify-between gap-4">
            <span className="truncate text-muted">{[next.airline, next.flight].filter(Boolean).join(" · ")}</span>
            <span className="shrink-0 rounded-full bg-leaf-deep px-3 py-1 text-sm font-medium text-white">
              {inDays(daysBetween(now, next.date))}
            </span>
          </span>
          <span className="mt-4 block text-5xl leading-none font-semibold tracking-tight sm:text-6xl lg:text-7xl">
            <RouteLine from={next.from} to={next.to} sep={t.routeTo} plate="size-11 sm:size-13" />
          </span>
          <span className="mt-2 flex justify-between gap-4 text-muted">
            <span className="truncate">{city(next.from)}</span>
            <span className="truncate text-right">{city(next.to)}</span>
          </span>
          {/* Perforation: the stub below the tear line carries the boarding details. */}
          <span className="mt-5 flex justify-between gap-4 border-t-2 border-dashed border-line pt-4 whitespace-nowrap">
            {ticket.map(([k, v], i) => (
              <span key={k} className={i === ticket.length - 1 && i > 0 ? "text-right" : i === 1 ? "text-center" : ""}>
                <span className="block text-sm text-muted">{k}</span>
                <span className="block text-lg font-semibold">{v}</span>
              </span>
            ))}
          </span>
        </Link>
      )}


      {data.length === 0 ? (
        <p className="card mx-auto max-w-md px-6 py-12 text-center text-lg">{t.empty}</p>
      ) : (
        <div className="grid gap-4 sm:gap-5 lg:grid-cols-[5fr_7fr] lg:items-start">
          <section className="flex flex-col gap-4 sm:gap-5 lg:sticky lg:top-4">
            {/* Map and figures fit a laptop screen, so the lit route stays in view while hovering the list. */}
            <div className="card overflow-hidden p-0">
              <WorldMap flights={counted} label={t.mapLabel} className="max-lg:h-[55dvh] lg:max-h-[calc(100dvh-20rem)]" />
            </div>
            <dl className="card grid grid-cols-2 gap-x-4 gap-y-5 px-5 py-5 sm:grid-cols-3">
              {figures.map(([value, label]) => (
                <div key={label}>
                  <dt className="text-sm text-muted">{label}</dt>
                  <dd className="text-4xl leading-tight font-semibold tracking-tight">{number(value)}</dd>
                </div>
              ))}
            </dl>
          </section>

          <div className="flex flex-col gap-4 sm:gap-5">
            {/* Closed by default so the list starts high on a phone; open while a filter is active. */}
            <details open={filtered} className="group card px-2 py-1.5 open:pb-4">
              <summary className="flex w-fit cursor-pointer list-none items-center gap-2 rounded-full px-3 py-2 font-medium hover:bg-white/80 [&::-webkit-details-marker]:hidden">
                <Chevron className="size-4 motion-safe:transition-transform group-open:rotate-90" />
                {t.filters}
              </summary>
              {/* A plain GET form: the filters live in the URL, so a filtered view can be shared and Back undoes it. */}
              <form className="mt-2 grid grid-cols-2 items-end gap-x-3 gap-y-4 px-3 lg:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))_auto]">
                <label className="col-span-2 lg:col-span-1">
                  <span className={label}>{t.search}</span>
                  <input className="field" type="search" name="q" defaultValue={filter.q} placeholder={t.searchHint} />
                </label>
                <label>
                  <span className={label}>{t.year}</span>
                  <select className="field" name="year" defaultValue={filter.year}>
                    <option value="">{t.allYears}</option>
                    {yearOptions.map((y) => <option key={y}>{y}</option>)}
                  </select>
                </label>
                <label>
                  <span className={label}>{t.airline}</span>
                  <select className="field" name="airline" defaultValue={filter.airline}>
                    <option value="">{t.allAirlines}</option>
                    {airlineOptions.map((a) => <option key={a}>{a}</option>)}
                  </select>
                </label>
                <label className="col-span-2 lg:col-span-1">
                  <span className={label}>{t.when}</span>
                  <select className="field" name="when" defaultValue={filter.when}>
                    <option value="">{t.anyTime}</option>
                    <option value="upcoming">{t.upcoming}</option>
                    <option value="past">{t.past}</option>
                  </select>
                </label>
                <span className="flex items-center gap-4">
                  <button type="submit" className="rounded-full bg-ink px-6 py-3 font-medium text-white transition-colors hover:bg-ink/85">
                    {t.filter}
                  </button>
                  {filtered && <Link href="/" className="text-sm font-medium text-muted underline underline-offset-4 hover:text-ink">{t.clear}</Link>}
                </span>
              </form>
            </details>
            {flights.length === 0 && <p className="card px-6 py-12 text-center text-lg">{t.noMatch}</p>}
            {upcoming.length > 0 && group(t.upcoming, upcoming, true, "text-leaf-deep")}
            {[...years].map(([year, list]) => group(year, list, false))}
          </div>
        </div>
      )}
      <footer className="mt-auto flex justify-end gap-6 px-1 pt-4 pb-[env(safe-area-inset-bottom)]">
        <Link href="/privacy" className="text-sm text-muted hover:text-ink">{t.privacy}</Link>
        <form action={signOut}>
          <button type="submit" className="text-sm text-muted hover:text-ink">{t.signOut}</button>
        </form>
      </footer>
    </main>
  );
}
