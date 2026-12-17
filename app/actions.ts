"use server";

import { refresh } from "next/cache";
import { RedirectType, redirect } from "next/navigation";
import { consentPath } from "@/lib/consent";
import { FLIGHT_STATUSES } from "@/lib/flights";
import type { OutboxKind } from "@/lib/outbox";
import { createClient, requireUser } from "@/lib/supabase/server";

// A form field as text: FormData may also hold a File, which String() would turn into "[object File]".
const field = (formData: FormData, key: string) => {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
};

export async function signIn(formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: field(formData, "email"),
    password: field(formData, "password"),
  });
  const next = consentPath(formData.get("next"));
  if (error) redirect(`/login?${new URLSearchParams({ error: "1", ...(next && { next }) })}`);
  redirect(next ?? "/");
}

// The owner's answer to an OAuth client (the Claude connector): Supabase gives the client's address to go back to,
// with the code if approved.
export async function decideAuthorization(formData: FormData) {
  const supabase = await requireUser();
  const id = field(formData, "authorization_id");
  const { oauth } = supabase.auth;
  const { data } = await (field(formData, "decision") === "approve" ? oauth.approveAuthorization(id) : oauth.denyAuthorization(id));
  // Without an id the page says the request has expired.
  redirect(data?.redirect_url ?? "/oauth/consent");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

function flightFromForm(formData: FormData) {
  const code = (key: string) => field(formData, key).trim().toUpperCase();
  const optional = (key: string) => field(formData, key).trim() || null;
  return {
    date: field(formData, "date"),
    origin: code("from"),
    destination: code("to"),
    airline: field(formData, "airline").trim(),
    flight: optional("flight")?.toUpperCase() ?? null,
    pnr: optional("pnr")?.toUpperCase() ?? null,
    status: FLIGHT_STATUSES.find((s) => s === field(formData, "status")) ?? "booked",
    // Cleared by hand: null, so a wrong time can be removed.
    departure_time: optional("time"),
    arrival_time: optional("arrivalTime"),
  };
}

// 23505 = the (date, origin, destination, flight) unique constraint: the leg is already logged.
const errorParam = (code: string): WriteResult => (code === "23505" ? "duplicate" : "failed");

export type WriteResult = "ok" | "duplicate" | "failed";

// The write itself, without the redirect: the forms and the offline queue share it.
async function writeFlight(kind: OutboxKind, formData: FormData): Promise<WriteResult> {
  const supabase = await requireUser();
  const id = Number(formData.get("id"));
  const flights = supabase.from("flights");
  const write = {
    add: () => flights.insert(flightFromForm(formData)),
    update: () => flights.update(flightFromForm(formData)).eq("id", id),
    delete: () => flights.delete().eq("id", id),
  }[kind];
  const { error } = await write();
  return error ? errorParam(error.code) : "ok";
}

export async function addFlight(formData: FormData) {
  const result = await writeFlight("add", formData);
  if (result !== "ok") redirect(`/flights/new?error=${result}`);
  refresh();
  // Replace, so Back from the list does not reopen the form just submitted.
  redirect("/", RedirectType.replace);
}

export async function updateFlight(formData: FormData) {
  const result = await writeFlight("update", formData);
  if (result !== "ok") redirect(`/flights/${Number(formData.get("id"))}?error=${result}`);
  refresh();
  // Replace, so Back from the list does not reopen the form just submitted.
  redirect("/", RedirectType.replace);
}

export async function deleteFlight(formData: FormData) {
  if ((await writeFlight("delete", formData)) !== "ok") throw new Error("Delete failed");
  refresh();
  // Replace, so Back from the list does not reopen the form just submitted.
  redirect("/", RedirectType.replace);
}

// A write made offline, sent when the network is back (components/offline.tsx). No redirect: the
// caller stays where it is. An update or delete of a flight removed meanwhile touches no row: done.
export async function replayFlight(kind: OutboxKind, formData: FormData) {
  const result = await writeFlight(kind, formData);
  if (result === "ok") refresh();
  return result;
}
