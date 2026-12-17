import { airports, departsOn, type Flight } from "@/lib/flights";

const hm = (time?: string | null) => time?.slice(0, 5) ?? null;

const end = (code: string, time: string | null, terminal?: string | null, gate?: string | null) => ({
  airport: code,
  city: airports[code]?.city ?? null,
  timeZone: airports[code]?.tz ?? null,
  time,
  terminal: terminal ?? null,
  gate: gate ?? null,
});

// What the Claude connector answers: the flights from today on, soonest first. Dates and times are local to
// each airport. estimatedTime is there only while a delay notice stands, estimatedDate is then its day.
export function upcomingFlights(list: (Flight & { id: number })[], now: string) {
  return list
    .filter((f) => departsOn(f) >= now)
    .sort((a, b) => `${a.date}${a.time ?? ""}`.localeCompare(`${b.date}${b.time ?? ""}`))
    .map((f) => ({
      id: f.id,
      date: f.date,
      airline: f.airline,
      flight: f.flight ?? null,
      pnr: f.pnr ?? null,
      status: f.status ?? "booked",
      departure: {
        ...end(f.from, hm(f.time), f.terminal, f.gate),
        estimatedTime: hm(f.estimatedTime),
        estimatedDate: f.estimatedTime ? departsOn(f) : null,
      },
      arrival: end(f.to, hm(f.arrivalTime), f.arrivalTerminal, f.arrivalGate),
    }));
}
