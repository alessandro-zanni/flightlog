import Anthropic from "@anthropic-ai/sdk";
import type { Tables, TablesInsert, TablesUpdate } from "@/lib/database.types";

// What the Cloudflare Email Worker posts to /api/inbound.
export type InboundEmail = { from: string; subject: string; date?: string; text?: string; html?: string };

type Route = { date: string; from: string; to: string };
type Leg = Route & {
  airline: string;
  flight: string | null;
  status: "confirmed" | "cancelled";
  replaces: Route | null;
  time?: string | null;
  terminal?: string | null;
  arrivalTime?: string | null;
  arrivalTerminal?: string | null;
};
export type Extraction = { pnr: string | null; complete: boolean; legs: Leg[] };

type Row = Tables<"flights">;
export type Plan = { insert: TablesInsert<"flights">[]; update: { id: number; values: TablesUpdate<"flights"> }[]; remove: number[] };

const ROUTE = {
  date: { type: "string", description: "Local departure date, YYYY-MM-DD" },
  from: { type: "string", description: "Departure airport IATA code" },
  to: { type: "string", description: "Arrival airport IATA code" },
};

const SCHEMA = {
  type: "object",
  properties: {
    pnr: { type: ["string", "null"], description: "Booking reference" },
    complete: {
      type: "boolean",
      description: "True if the email lists every current leg of the booking (a full itinerary or confirmation)",
    },
    legs: {
      type: "array",
      items: {
        type: "object",
        properties: {
          ...ROUTE,
          airline: { type: "string", description: "Operating airline name, e.g. Ryanair" },
          flight: { type: ["string", "null"], description: "Flight number, e.g. FR1234" },
          time: { type: ["string", "null"], description: "Local departure time, HH:MM, if the email states it" },
          terminal: { type: ["string", "null"], description: "Terminal of the departure airport, e.g. 1 or 2E, if the email states it" },
          arrivalTime: { type: ["string", "null"], description: "Local arrival time, HH:MM, if the email states it" },
          arrivalTerminal: { type: ["string", "null"], description: "Terminal of the arrival airport, if the email states it" },
          status: { type: "string", enum: ["confirmed", "cancelled"] },
          replaces: {
            anyOf: [
              { type: "null" },
              { type: "object", properties: ROUTE, required: ["date", "from", "to"], additionalProperties: false },
            ],
            description: "For a changed leg: the original leg it replaces",
          },
        },
        required: ["date", "from", "to", "airline", "flight", "time", "terminal", "arrivalTime", "arrivalTerminal", "status", "replaces"],
        additionalProperties: false,
      },
    },
  },
  required: ["pnr", "complete", "legs"],
  additionalProperties: false,
};

const SYSTEM = `You read one email forwarded by Alessandro Zanni about his flights: a booking confirmation,
an itinerary, a schedule change or a cancellation. List the legs it is about.
- One entry per leg: a return trip is two entries, a connection is one entry per segment.
- Only legs with Alessandro Zanni among the passengers. If the email names no passengers, assume he is one.
- status "cancelled" for legs the email cancels. For a leg moved to another time, date or route, give the new
  leg as "confirmed" with "replaces" set to the original leg when the email states it.
- complete = true only if the email lists every current leg of the booking (confirmations and itineraries do;
  a notice about one changed or cancelled leg does not).
- Offers, abandoned carts, price alerts, newsletters, check-in reminders without the itinerary: no legs.
- Use the local departure date. Airports as 3-letter IATA codes.
- terminal is the one the leg departs from, arrivalTerminal the one it lands at: keep them apart.`;

// ponytail: regex tag strip, enough for airline itineraries; use a real HTML parser if tables come out garbled
// Drops <style>, <script> and <head> blocks in one linear pass: a lazy regex backtracks on an unclosed tag.
function dropBlocks(html: string): string {
  const lower = html.toLowerCase();
  let out = "";
  let i = 0;
  for (const m of lower.matchAll(/<(style|script|head)[\s>]/g)) {
    if (m.index < i) continue;
    const close = `</${m[1]}>`;
    const end = lower.indexOf(close, m.index);
    if (end < 0) break;
    out += html.slice(i, m.index) + " ";
    i = end + close.length;
  }
  return out + html.slice(i);
}

export function htmlToText(html: string): string {
  return dropBlocks(html)
    .replace(/<(br|\/p|\/div|\/tr|\/li|\/h\d)[^<>]*>/gi, "\n")
    .replace(/<[^<>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    // Decimal and hex; a code point past Unicode would make fromCodePoint throw. &amp; last, so &amp;#65; stays text.
    .replace(/&#(\d+|x[\da-f]+);/gi, (_, n: string) => {
      const cp = Number(`0${n.toLowerCase()}`);
      return cp <= 0x10ffff ? String.fromCodePoint(cp) : "\ufffd";
    })
    .replace(/&amp;/g, "&")
    .replace(/[ \t]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

// Ryanair labels its HTML as text/plain: treat any HTML-looking part as HTML.
const looksHtml = (s: string) => /(^<!DOCTYPE)|(<html[\s>])/i.test(s.slice(0, 500));

export function emailHtml(email: InboundEmail): string {
  const text = email.text?.trim() ?? "";
  return looksHtml(text) ? text : (email.html ?? "");
}

export function emailBody(email: InboundEmail): string {
  const text = email.text?.trim() ?? "";
  return text && !looksHtml(text) ? text : htmlToText(emailHtml(email));
}

const code = (s: string) => s.trim().toUpperCase();

// schema.org FlightReservation microdata, as in Ryanair itineraries: codes and times, whatever the
// mail's language. The model once read a Catalan itinerary backwards (issue #7); these win over it.
type MicroLeg = {
  date: string;
  from: string;
  to: string;
  flight: string | null;
  airline: string;
  status: Leg["status"] | null;
  time?: string;
  terminal?: string;
  arrivalTime?: string;
  arrivalTerminal?: string;
};

const attr = (tag: string, name: string) => new RegExp(String.raw`\s${name}=["']([^"']*)["']`, "i").exec(tag)?.[1];

// itemprop -> value for one reservation. iataCode and name are keyed by the item they belong to
// (departureAirport.iataCode): the last itemprop that opened an itemscope.
function reservationProps(chunk: string): Map<string, string> {
  const props = new Map<string, string>();
  let scope = "";
  for (const m of chunk.matchAll(/<[^<>]*\sitemprop=["']([^"']+)["'][^<>]*>/gi)) {
    const [tag, name] = m;
    if (/\sitemscope[\s=>]/i.test(tag)) {
      scope = name;
      continue;
    }
    const key = name === "iataCode" || name === "name" ? `${scope}.${name}` : name;
    const text = /^[^<]*/.exec(chunk.slice(m.index + tag.length))![0];
    if (!props.has(key)) props.set(key, (attr(tag, "content") ?? attr(tag, "href") ?? text).trim());
  }
  return props;
}

function microLeg(p: Map<string, string>): MicroLeg | null {
  const date = p.get("departureTime")?.slice(0, 10) ?? "";
  const from = code(p.get("departureAirport.iataCode") ?? "");
  if (!date || !from) return null;
  const number = (p.get("flightNumber") ?? "").replace(/\s+/g, "").toUpperCase();
  const prefix = /^\d+$/.test(number) ? code(p.get("airline.iataCode") ?? "") : "";
  const status = p.get("reservationStatus");
  let legStatus: MicroLeg["status"] = null;
  if (status) legStatus = /cancel/i.test(status) ? "cancelled" : "confirmed";
  return {
    date,
    from,
    to: code(p.get("arrivalAirport.iataCode") ?? ""),
    flight: prefix + number || null,
    airline: p.get("airline.name") ?? "",
    status: legStatus,
    time: p.get("departureTime")?.slice(11, 16) || undefined,
    terminal: p.get("departureTerminal") || undefined,
    arrivalTime: p.get("arrivalTime")?.slice(11, 16) || undefined,
    arrivalTerminal: p.get("arrivalTerminal") || undefined,
  };
}

// One reservation per passenger and leg: keep one per leg.
export function microdataLegs(html: string): MicroLeg[] {
  const chunks = html.split(/<[^<>]*\sitemtype=["']https?:\/\/schema\.org\/FlightReservation["'][^<>]*>/i).slice(1);
  const legs = chunks.map((c) => microLeg(reservationProps(c))).filter((l) => l !== null);
  return legs.filter((l, i) => legs.findIndex((o) => o.date === l.date && o.from === l.from && o.flight === l.flight) === i);
}

// Microdata legs replace the model's. The model still decides whether the mail is about Alessandro's
// flights at all (no legs: unchanged), the PNR and completeness, and fills what the markup leaves out:
// an empty arrival code comes from the model's leg that day, else from the next leg (round trip).
export function applyMicrodata(ex: Extraction, html: string): Extraction {
  const micro = microdataLegs(html);
  if (!micro.length || !ex.legs.length) return ex;
  const legs = micro.map((l, i): Leg => {
    // The leg leaving this airport first: on a connection day the one landing here is the previous leg.
    const sameDay = ex.legs.filter((m) => m.date === l.date);
    const model = sameDay.find((m) => code(m.from) === l.from) ?? sameDay.find((m) => code(m.to) === l.from);
    const modelTo = model && [code(model.from), code(model.to)].find((c) => c !== l.from);
    return {
      date: l.date,
      from: l.from,
      to: l.to || modelTo || (micro[i + 1] ?? micro[0]).from,
      airline: model?.airline || l.airline,
      flight: l.flight ?? model?.flight ?? null,
      status: l.status ?? model?.status ?? "confirmed",
      replaces: model?.replaces ?? null,
      time: l.time ?? model?.time,
      terminal: l.terminal ?? model?.terminal,
      arrivalTime: l.arrivalTime ?? model?.arrivalTime,
      arrivalTerminal: l.arrivalTerminal ?? model?.arrivalTerminal,
    };
  });
  return { ...ex, legs };
}
const validRoute = (r: Route) =>
  /^\d{4}-\d{2}-\d{2}$/.test(r.date) &&
  !Number.isNaN(Date.parse(r.date)) &&
  /^[A-Z]{3}$/.test(code(r.from)) &&
  /^[A-Z]{3}$/.test(code(r.to)) &&
  code(r.from) !== code(r.to);
const sameRoute = (row: Row, r: Route) =>
  row.date === r.date && row.origin === code(r.from) && row.destination === code(r.to);

// No airline mails a "checked in" notice, but Ryanair resends the itinerary at check-in. A mail about a leg
// we already have, received from two days before departure to the day itself, marks it checked in.
// ponytail: date heuristic, a bag bought in those two days counts too; a flight counts anyway once it departs.
export function isCheckIn(receivedAt: string | undefined, departure: string): boolean {
  const days = (Date.parse(departure) - Date.parse(receivedAt ?? "")) / 86_400_000;
  return days > -1 && days <= 2;
}

// Set by hand after the fact (missed the flight, denied boarding): the import never touches these rows, so a
// rebooking mail adds the new flight and the old one stays on record.
const manual = (r: Row) => r.status === "missed" || r.status === "denied";

// The status a mail confirming this leg moves the row to, if any: checked in near departure, or back to
// booked when the airline confirms a leg it had cancelled.
function nextStatus(row: Row, receivedAt: string | undefined): Row["status"] | undefined {
  if (row.status === "cancelled") return "booked";
  if (row.status === "booked" && isCheckIn(receivedAt, row.date)) return "checked_in";
  return undefined;
}

// A bad time would fail the cast in apply_flight_plan and lose the whole mail, so it is dropped here.
// The seconds match what Postgres returns for a time column, so a re-sent mail changes nothing.
const clockTime = (time: string | null | undefined) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(time?.trim() ?? "") ? `${time!.trim()}:00` : undefined);
const terminalName = (terminal: string | null | undefined) => terminal?.trim().replace(/^(terminal|t)\s*/i, "").toUpperCase() || undefined;

// Times and terminals are left out when the mail has none: a value already stored stays.
function legValues(leg: Leg, pnr: string | null) {
  const time = clockTime(leg.time);
  const terminal = terminalName(leg.terminal);
  const arrivalTime = clockTime(leg.arrivalTime);
  const arrivalTerminal = terminalName(leg.arrivalTerminal);
  return {
    date: leg.date,
    origin: code(leg.from),
    destination: code(leg.to),
    airline: leg.airline.trim(),
    flight: leg.flight?.replace(/\s+/g, "").toUpperCase() || null,
    pnr,
    ...(time && { departure_time: time }),
    ...(terminal && { departure_terminal: terminal }),
    ...(arrivalTime && { arrival_time: arrivalTime }),
    ...(arrivalTerminal && { arrival_terminal: arrivalTerminal }),
  };
}

function replacedRow(candidates: Row[], leg: Leg): Row | undefined {
  const old = leg.replaces;
  return old && validRoute(old) ? candidates.find((r) => sameRoute(r, old)) : undefined;
}

// Adds this leg's write to the plan and returns the id of the existing row it matched, if any.
// rebookable: cancelled rows of other bookings. The unique key has no PNR, so the same flight rebooked under a
// new PNR can only be that row again: an insert would be silently skipped.
function planLeg(plan: Plan, leg: Leg, candidates: Row[], rebookable: Row[], pnr: string | null, receivedAt?: string): number | undefined {
  const values = legValues(leg, pnr);
  const current = candidates.find((r) => sameRoute(r, leg)) ?? rebookable.find((r) => sameRoute(r, leg) && r.flight === values.flight);

  if (leg.status === "cancelled") {
    if (current && current.status !== "cancelled") plan.update.push({ id: current.id, values: { ...values, status: "cancelled" } });
    return current?.id;
  }
  const target = current ?? replacedRow(candidates, leg);
  if (!target) {
    plan.insert.push(values);
    return undefined;
  }
  const status = nextStatus({ ...target, date: values.date }, receivedAt);
  const next: TablesUpdate<"flights"> = status ? { ...values, status } : values;
  const changed = Object.entries(next).some(([k, v]) => v !== null && v !== target[k as keyof Row]);
  if (changed) plan.update.push({ id: target.id, values: next });
  return target.id;
}

// Model output + the rows it may touch -> what to write. Legs that would fail the table's checks are
// dropped, not the whole email. A complete itinerary is the booking's current state: its other legs go.
// A cancelled leg stays on record with status cancelled.
export function planChanges(existing: Row[], ex: Extraction, receivedAt?: string): Plan {
  const pnr = ex.pnr?.trim().toUpperCase() || null;
  // A row belongs to this booking if it has the same PNR, or no PNR at all (entered by hand).
  const candidates = existing.filter((r) => !manual(r) && (!pnr || r.pnr === pnr || r.pnr === null));
  const rebookable = existing.filter((r) => r.status === "cancelled" && !candidates.includes(r));
  const plan: Plan = { insert: [], update: [], remove: [] };
  const kept = new Set<number>();
  let dropped = false;

  for (const leg of ex.legs) {
    if (!validRoute(leg) || !leg.airline.trim()) {
      dropped = true;
      continue;
    }
    const id = planLeg(plan, leg, candidates, rebookable, pnr, receivedAt);
    if (id !== undefined) kept.add(id);
  }

  // A dropped leg may be a row we have: the itinerary no longer tells which rows are gone.
  if (ex.complete && pnr && !dropped) plan.remove = candidates.filter((r) => r.pnr === pnr && !kept.has(r.id)).map((r) => r.id);
  return plan;
}

// Every date the extraction mentions: the rows planChanges may need, besides those with the same PNR.
export function mentionedDates(ex: Extraction): string[] {
  const dates = ex.legs.flatMap((l) => [l.date, l.replaces?.date ?? ""]);
  return [...new Set(dates.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)))];
}

// A delay notice (Ryanair, Italian or English), read without the model, which would take the new time for a schedule
// change. Known by its subject, not the sender, so one forwarded by hand is caught too. The body states the new
// time in one fixed sentence; the notices past two hours or once on board state none.
// ponytail: add the sentence of another language or airline when its first notice shows up.
export type Delay = { pnr: string; flight: string; time: string | null };

export const isDelayNotice = (email: InboundEmail) => /volo ritardato|your flight .* has been delayed/i.test(email.subject);

// null: a delay notice whose flight or booking reference cannot be read.
export function delayNotice(email: InboundEmail): Delay | null {
  const flight = /\b([A-Z][A-Z\d] ?\d{1,4})\b/.exec(email.subject)?.[1].replace(" ", "");
  const pnr = /(?:prenotazione Ryanair:|booking reference:?)\s*([A-Z\d]{5,8})\b/i.exec(email.subject)?.[1].toUpperCase();
  if (!flight || !pnr) return null;
  const time = /(?:orario di partenza stimato è|estimated departure time is)\s*(\d{2}:\d{2})/i.exec(emailBody(email).replace(/\s+/g, " "))?.[1];
  return { pnr, flight, time: clockTime(time) ?? null };
}

// The first notice does not state the flight's date: take the row closest to the day the mail arrived, at most a
// day away, so an old notice forwarded again never lands on another flight.
export function delayedRow<T extends Pick<Row, "date">>(rows: T[], receivedAt: string | undefined): T | undefined {
  const day = new Date(receivedAt || Date.now()).toISOString().slice(0, 10);
  const away = (r: T) => Math.abs(Date.parse(r.date) - Date.parse(day)) / 86_400_000;
  return rows.filter((r) => away(r) <= 1).sort((a, b) => away(a) - away(b))[0];
}

export async function extractFlights(email: InboundEmail, client = new Anthropic()): Promise<Extraction> {
  const response = await client.messages.create({
    model: "claude-haiku-5-5",
    max_tokens: 16000,
    output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
    system: SYSTEM,
    messages: [
      {
        role: "user",
        content: `From: ${email.from}\nDate: ${email.date ?? "unknown"}\nSubject: ${email.subject}\n\n${emailBody(email)}`,
      },
    ],
  });
  if (response.stop_reason === "refusal") throw new Error(`Extraction refused: ${response.stop_details?.category}`);
  if (response.stop_reason === "max_tokens") throw new Error("Extraction cut off at max_tokens");
  const text = response.content.find((b) => b.type === "text");
  if (!text) throw new Error("Extraction returned no text");
  return applyMicrodata(JSON.parse(text.text) as Extraction, emailHtml(email));
}
