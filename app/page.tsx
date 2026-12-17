import Link from "next/link";
import type { ReactNode } from "react";
import { Chevron, Plane, Plate, Plus, Route, RouteLine } from "@/components/pictograms";
import { SignOut } from "@/components/sign-out";
import { routeKey, WorldMap } from "@/components/world-map";
import { refreshDepartures } from "@/lib/departure";
import { active, airports, counts, delayed, departsOn, FLIGHT_COLUMNS, filterFlights, stats, type Flight, type FlightFilter } from "@/lib/flights";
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
  const nextFlight = data.findLast((f) => departsOn(f) >= now && active(f));
  const next = nextFlight && daysBetween(now, departsOn(nextFlight)) <= 7 ? nextFlight : undefined;
  const flights = filterFlights(data, filter, now);
  const upcoming = flights.filter((f) => departsOn(f) >= now).reverse();
  const past = flights.filter((f) => departsOn(f) < now);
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

  // Scheduled time struck through, then the new one; the words are for screen readers, which skip the strike.
  const newTime = (f: Flight) => (
    <>
      {f.time && (
        <>
          <span className="sr-only">{t.scheduledTime} </span>
          <s className="font-normal text-muted">{hm(f.time)}</s>{" "}
        </>
      )}
      <span className="sr-only">{t.newTime} </span>
      {hm(f.estimatedTime)}
    </>
  );

  const badgeTone = (f: Flight) => {
    if (delayed(f)) return "border border-line bg-white text-ink";
    return active(f) ? "bg-leaf-soft text-leaf-deep" : "bg-alert-soft text-alert";
  };
  const badge = (f: Flight) => (
    <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-medium ${badgeTone(f)}`}>
      {delayed(f) ? t.delayed : t[f.status ?? "booked"]}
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
          <span className={`block max-w-64 text-lg font-semibold ${active(f) ? "" : "text-muted"}`}>
            <RouteLine from={f.from} to={f.to} sep={t.routeTo} plate="size-5" dim={!active(f)} />
          </span>
          <span className="block truncate text-sm text-muted">
            <Route from={city(f.from)} to={city(f.to)} sep={t.routeTo} />
          </span>
        </span>
        <span className="text-right text-sm sm:text-left">
          {f.airline}
          {upcomingRow && delayed(f) && <span className="block font-semibold">{newTime(f)}</span>}
        </span>
        <span className="hidden text-sm text-muted sm:block">{f.flight}</span>
        <span className="hidden text-sm tracking-wide text-muted sm:block">{upcomingRow ? f.pnr : ""}</span>
      </Link>
    </li>
  );

  const group = (title: string, list: (Flight & { id: number })[], upcomingRow: boolean, tone = "") => (
    <section key={title} className="card overflow-hidden">
      <h2 className={`px-5 pt-4 pb-1 text-xl font-semibold ${tone}`}>{title}</h2>
      <ul className="divide-y divide-line">{list.map((f) => row(f, upcomingRow))}</ul>
    </section>
  );

  // A wrapping set of pill links for one filter, the current value filled in ink; the other filters are kept.
  const chips = (key: "year" | "airline" | "when", title: string, options: [string, string][]) => (
    <div role="group" aria-label={title}>
      <span className={label}>{title}</span>
      <div className="flex flex-wrap gap-2">
        {options.map(([value, text]) => {
          const params = new URLSearchParams(Object.entries({ ...filter, [key]: value }).filter(([, v]) => v));
          const on = filter[key] === value;
          return (
            <Link
              key={value || "all"}
              href={params.size ? `/?${params}` : "/"}
              scroll={false}
              aria-current={on ? "true" : undefined}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                on ? "bg-ink text-white" : "border border-line bg-white/80 hover:border-ink/25 hover:bg-white"
              }`}
            >
              {text}
            </Link>
          );
        })}
      </div>
    </div>
  );

  // Ticket cells: whatever is known about the next departure.
  const ticket = next && ([
    [t.date, date(departsOn(next), { weekday: "short", day: "numeric", month: "short" })],
    [t.departureTime, delayed(next) ? newTime(next) : hm(next.time)],
    [t.gate, next.gate],
  ] as [string, ReactNode][]).filter(([, v]) => !!v);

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
        // Two halves of one pass, notched at the tear line; the shadow follows the notches.
        <Link href={`/flights/${next.id}`} className="ticket block">
          <span className="ticket-top block rounded-t-[28px] px-5 pt-5 pb-5 sm:px-7 sm:pt-7">
            <span className="flex items-center justify-between gap-4">
              <span className="truncate text-muted">{[next.airline, next.flight].filter(Boolean).join(" · ")}</span>
              <span className="flex shrink-0 gap-2 text-sm font-medium">
                {delayed(next) && <span className="rounded-full border border-line bg-white px-3 py-1 text-ink">{t.delayed}</span>}
                <span className="rounded-full bg-leaf-deep px-3 py-1 text-white">{inDays(daysBetween(now, departsOn(next)))}</span>
              </span>
            </span>
            <span className="mt-4 block text-5xl leading-none font-semibold tracking-tight sm:text-6xl lg:text-7xl">
              <RouteLine from={next.from} to={next.to} sep={t.routeTo} plate="size-11 sm:size-13" />
            </span>
            <span className="mt-2 flex justify-between gap-4 text-muted">
              <span className="truncate">{city(next.from)}</span>
              <span className="truncate text-right">{city(next.to)}</span>
            </span>
          </span>
          {/* The stub below the tear line carries the boarding details. */}
          <span className="ticket-stub block rounded-b-[28px] px-5 pb-5 sm:px-7 sm:pb-7">
            <span aria-hidden className="mx-2 block border-t-2 border-dashed border-line" />
            <span className="flex justify-between gap-4 pt-4 whitespace-nowrap">
              {ticket.map(([k, v], i) => (
                <span key={k} className={i === ticket.length - 1 && i > 0 ? "text-right" : i === 1 ? "text-center" : ""}>
                  <span className="block text-sm text-muted">{k}</span>
                  <span className="block text-lg font-semibold">{v}</span>
                </span>
              ))}
            </span>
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

          <div className="flex min-w-0 flex-col gap-4 sm:gap-5">
            {/* Closed by default so the list starts high on a phone; open while a filter is active. */}
            <details open={filtered} className="group card min-w-0 px-2 py-1.5 open:pb-4">
              <summary className="flex w-fit cursor-pointer list-none items-center gap-2 rounded-full px-3 py-2 font-medium hover:bg-white/80 [&::-webkit-details-marker]:hidden">
                <Chevron className="size-4 motion-safe:transition-transform group-open:rotate-90" />
                {t.filters}
              </summary>
              {/* Filters live in the URL: each chip is a plain link, so a filtered view can be shared and Back undoes it. */}
              <div className="mt-1 flex flex-col gap-4 px-3">
                <form>
                  <label>
                    <span className={label}>{t.search}</span>
                    <input className="field" type="search" name="q" enterKeyHint="search" defaultValue={filter.q} placeholder={t.searchHint} />
                  </label>
                  {(["year", "airline", "when"] as const).map((k) => filter[k] && <input key={k} type="hidden" name={k} value={filter[k]} />)}
                </form>
                {chips("when", t.when, [["", t.anyTime], ["upcoming", t.upcoming], ["past", t.past]])}
                {chips("year", t.year, [["", t.allYears], ...yearOptions.map((y): [string, string] => [y, y])])}
                {chips("airline", t.airline, [["", t.allAirlines], ...airlineOptions.map((a): [string, string] => [a, a])])}
                {filtered && (
                  <Link href="/" className="w-fit text-sm font-medium text-muted underline underline-offset-4 hover:text-ink">{t.clear}</Link>
                )}
              </div>
            </details>
            {flights.length === 0 && <p className="card px-6 py-12 text-center text-lg">{t.noMatch}</p>}
            {upcoming.length > 0 && group(t.upcoming, upcoming, true, "text-leaf-deep")}
            {[...years].map(([year, list]) => group(year, list, false))}
          </div>
        </div>
      )}
      <footer className="mt-auto flex justify-end gap-6 px-1 pt-4 pb-[env(safe-area-inset-bottom)]">
        <Link href="/privacy" className="text-sm text-muted hover:text-ink">{t.privacy}</Link>
        <SignOut label={t.signOut} />
      </footer>
    </main>
  );
}
