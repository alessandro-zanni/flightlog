import Link from "next/link";
import { OfflineForm } from "@/components/offline-form";
import { Arrow, Chevron, RouteLine } from "@/components/pictograms";
import { WorldMap, routeKey } from "@/components/world-map";
import { FLIGHT_STATUSES, durationMin, type Flight } from "@/lib/flights";
import type { getI18n } from "@/lib/i18n";

type I18n = Awaited<ReturnType<typeof getI18n>>;

const field = "field";
const label = "mb-1.5 block text-sm font-medium text-muted";

const hm = (time?: string | null) => time?.slice(0, 5);

// "08:10 → 10:25 · 2 h 15 min", then terminal and gate at each end: whatever is known.
function details(f: Flight, t: I18n["t"]) {
  const min = durationMin(f);
  const times = [hm(f.time), f.arrivalTime && `→ ${hm(f.arrivalTime)}`].filter(Boolean).join(" ");
  const end = (code: string, terminal?: string | null, gate?: string | null) =>
    (terminal || gate) && [code, terminal && `${t.terminal} ${terminal}`, gate && `${t.gate} ${gate}`].filter(Boolean).join(" ");
  return [
    [times, min && `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")} min`].filter(Boolean).join(" · "),
    [end(f.from, f.terminal, f.gate), end(f.to, f.arrivalTerminal, f.arrivalGate)].filter(Boolean).join(" · "),
  ].filter(Boolean);
}

// Back to the list: a round white button with its label, as in the rest of the app.
export function BackLink({ href, label }: Readonly<{ href: string; label: string }>) {
  return (
    <Link href={href} className="group flex items-center gap-3 rounded-full font-medium">
      <span className="flex size-11 items-center justify-center rounded-full bg-white shadow-[0_10px_24px_-12px_rgb(92_64_52/0.45)] motion-safe:transition-transform motion-safe:group-hover:-translate-x-0.5">
        <Chevron className="size-5 rotate-180" />
      </span>
      {label}
    </Link>
  );
}

// One page shape for adding and editing: the route heads the page, the form sits in a card below.
export function FlightPage({
  i18n,
  title,
  flight,
  allFlights,
  action,
  error,
  footer,
}: Readonly<{
  i18n: I18n;
  title: string;
  flight?: Flight & { id: number };
  allFlights: Flight[];
  action: (formData: FormData) => Promise<void>;
  error?: string;
  footer?: React.ReactNode;
}>) {
  const { t } = i18n;
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-5 px-4 pb-6 sm:px-6">
      <header className="flex h-16 items-center pt-[env(safe-area-inset-top)]">
        <BackLink href="/" label={t.back} />
      </header>
      <div className="px-1">
        <h1 className="text-4xl leading-none font-semibold tracking-tight sm:text-5xl">
          {flight ? <RouteLine from={flight.from} to={flight.to} sep={t.routeTo} /> : title}
        </h1>
        {flight && details(flight, t).map((line) => (
          <p key={line} className="mt-2 text-muted">
            {line}
          </p>
        ))}
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="card p-5 sm:p-6">
          <OfflineForm action={action} kind={flight ? "update" : "add"} className="grid grid-cols-2 content-start items-end gap-x-3 gap-y-4">
            {flight && <input type="hidden" name="id" value={flight.id} />}
            {error && (
              <p role="alert" className="col-span-2 rounded-2xl bg-alert-soft px-4 py-3 font-medium text-alert">
                {error === "duplicate" ? t.duplicate : t.saveFailed}
              </p>
            )}
            <label className="col-span-2">
              <span className={label}>{t.date}</span>
              <input className={field} name="date" type="date" defaultValue={flight?.date} required />
            </label>
            <label className="col-span-2">
              <span className={label}>{t.status}</span>
              <select className={field} name="status" defaultValue={flight?.status ?? "booked"}>
                {FLIGHT_STATUSES.map((s) => <option key={s} value={s}>{t[s]}</option>)}
              </select>
            </label>
            {(["from", "to"] as const).map((key) => (
              <label key={key}>
                <span className={label}>{t[key]}</span>
                <input
                  className={`${field} font-semibold uppercase`}
                  name={key}
                  defaultValue={flight?.[key]}
                  placeholder="BLQ"
                  pattern="[A-Za-z]{3}"
                  maxLength={3}
                  autoCapitalize="characters"
                  autoComplete="off"
                  title={t.iataHint}
                  required
                />
              </label>
            ))}
            <label className="col-span-2">
              <span className={label}>{t.airline}</span>
              <input className={field} name="airline" defaultValue={flight?.airline} placeholder="Ryanair" required />
            </label>
            {(["time", "arrivalTime"] as const).map((key) => (
              <label key={key}>
                <span className={label}>
                  {key === "time" ? t.departureTime : t.arrivalTime} <span className="font-normal">({t.optional})</span>
                </span>
                <input className={field} name={key} type="time" defaultValue={hm(flight?.[key]) ?? ""} />
              </label>
            ))}
            <label>
              <span className={label}>
                {t.flightNo} <span className="font-normal">({t.optional})</span>
              </span>
              <input
                className={`${field} uppercase`}
                name="flight"
                defaultValue={flight?.flight ?? ""}
                placeholder="FR1234"
                autoCapitalize="characters"
              />
            </label>
            <label>
              <span className={label}>
                {t.pnr} <span className="font-normal">({t.optional})</span>
              </span>
              <input
                className={`${field} uppercase`}
                name="pnr"
                defaultValue={flight?.pnr ?? ""}
                autoCapitalize="characters"
                autoComplete="off"
              />
            </label>
            <button type="submit" className="col-span-2 mt-2 flex items-center justify-center gap-3 rounded-full bg-ink px-4 py-4 text-lg font-medium text-white transition-colors hover:bg-ink/85">
              {flight ? t.save : t.create}
              <Arrow className="size-5" />
            </button>
          </OfflineForm>
          {footer}
        </div>
        {flight && (
          <div className="card overflow-hidden p-0">
            <WorldMap flights={allFlights} label={t.mapLabel} highlight={routeKey(flight)} />
          </div>
        )}
      </div>
    </main>
  );
}
