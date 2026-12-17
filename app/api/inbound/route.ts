import { timingSafeEqual } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { delayedRow, delayNotice, extractFlights, isDelayNotice, mentionedDates, planChanges, type InboundEmail } from "@/lib/inbound";

// Saves the new departure time of a delayed flight. The Worker bounces a mail only on an error or on `extracted: 0`:
// a notice with nothing to save (no new time, another passenger's booking) is accepted and ignored.
async function saveDelay(supabase: SupabaseClient<Database>, email: InboundEmail) {
  const notice = delayNotice(email);
  if (!notice) return Response.json({ error: "unreadable delay notice" }, { status: 422 });
  if (!notice.time) return Response.json({ delay: "no new time" });
  const { data, error } = await supabase.from("flights").select("id, date").eq("pnr", notice.pnr).eq("flight", notice.flight);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  const row = delayedRow(data, email.date);
  if (!row) return Response.json({ delay: "unknown flight" });
  const saved = await supabase.from("flights").update({ departure_estimated_time: notice.time }).eq("id", row.id);
  if (saved.error) return Response.json({ error: saved.error.message }, { status: 500 });
  return Response.json({ delay: "saved" });
}

// Called by the Cloudflare Email Worker for each mail sent to flights@alessandrozanni.dev.
export async function POST(request: Request) {
  const expected = Buffer.from(`Bearer ${process.env.INBOUND_SECRET ?? ""}`);
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  if (!process.env.INBOUND_SECRET || given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const email = (await request.json()) as InboundEmail;
  // Secret key: no user session here, RLS is bypassed on purpose.
  const supabase = createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!);
  // Before the model: it would overwrite the scheduled time and mark the flight checked in.
  if (isDelayNotice(email)) return saveDelay(supabase, email);

  const extraction = await extractFlights(email);
  if (extraction.legs.length === 0) return Response.json({ extracted: 0 });
  // The PNR ends up in a PostgREST filter string: accept only what a booking reference looks like.
  const pnr = extraction.pnr?.trim().toUpperCase() ?? "";
  extraction.pnr = /^[A-Z0-9]{5,8}$/.test(pnr) ? pnr : null;

  const dates = mentionedDates(extraction).join(",");
  const filters = [extraction.pnr && `pnr.eq.${extraction.pnr}`, dates && `date.in.(${dates})`].filter(Boolean);
  const existing = filters.length ? await supabase.from("flights").select().or(filters.join(",")) : { data: [], error: null };
  if (existing.error) return Response.json({ error: existing.error.message }, { status: 500 });

  // One transaction (supabase/migrations/*_apply_flight_plan.sql): all of the plan or none of it.
  const plan = planChanges(existing.data, extraction, email.date);
  const { error } = await supabase.rpc("apply_flight_plan", {
    p_remove: plan.remove,
    p_update: plan.update,
    p_insert: plan.insert,
  });
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({
    extracted: extraction.legs.length,
    inserted: plan.insert.length,
    updated: plan.update.length,
    removed: plan.remove.length,
  });
}
