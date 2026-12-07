"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { replayFlight } from "@/app/actions";
import type { Locale } from "@/lib/i18n";
import { list, remove, toFormData } from "@/lib/outbox";

// The pages saved on every online open, so they open offline too (the flight list links the rest).
// The new-flight form holds no data of its own and must always open offline.
const WARM = ["/", "/flights/new"];

// Empties the offline copy: on sign-out.
export function clearOfflineCopy() {
  navigator.serviceWorker?.controller?.postMessage({ type: "clear" });
  return globalThis.caches?.delete("pages");
}

// Registers the service worker (public/sw.js) and, offline, says so with the date of the copy on
// screen. Quiet muted text: being offline is not a failure. Strings come from the server layout,
// since lib/i18n reads request headers and cannot run here.
export function Offline({ locale, label, savedAtLabel, pendingLabels }: Readonly<{ locale: Locale; label: string; savedAtLabel: string; pendingLabels: [one: string, many: string] }>) {
  const router = useRouter();
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const [pending, setPending] = useState(0);
  const sending = useRef(false);

  // Sends the writes made offline, oldest first. A duplicate is a flight already logged: done.
  // A failure (no session, a page from an older build) stays queued for the next open.
  useEffect(() => {
    const send = async () => {
      setPending(list().length);
      if (sending.current || !navigator.onLine || location.pathname === "/login" || list().length === 0) return;
      sending.current = true;
      let sent = 0;
      // One at a time, in order: an edit must not overtake the add it depends on.
      for (const entry of list()) {
        const result = await replayFlight(entry.kind, toFormData(entry)).catch(() => "failed" as const);
        if (result === "failed") continue;
        remove(entry.id);
        sent++;
      }
      sending.current = false;
      setPending(list().length);
      if (sent) router.refresh();
    };
    void send();
    addEventListener("online", send);
    addEventListener("outbox", send);
    return () => {
      removeEventListener("online", send);
      removeEventListener("outbox", send);
    };
  }, [router]);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js")
      .then(() => {
        if (navigator.onLine) WARM.filter((p) => p !== location.pathname).forEach((p) => fetch(p, { headers: { accept: "text/html" } }).catch(() => {}));
      })
      .catch(() => {}); // No service worker: the app still works online.

    const update = () => {
      setOffline(!navigator.onLine);
      caches
        .match(location.href, { cacheName: "pages" })
        .then((res) => setSavedAt(res?.headers.get("x-saved-at") ?? null))
        .catch(() => setSavedAt(null));
    };
    update();
    addEventListener("online", update);
    addEventListener("offline", update);
    return () => {
      removeEventListener("online", update);
      removeEventListener("offline", update);
    };
  }, []);

  if (!offline && pending === 0) return null;
  const at = savedAt
    ? new Date(savedAt).toLocaleString(locale === "it" ? "it-IT" : "en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
    : null;
  const pendingText = pending === 1 ? pendingLabels[0] : pendingLabels[1].replace("{n}", String(pending));
  return (
    <p role="status" className="px-4 pt-2 text-center text-sm text-muted">
      {offline && (at ? savedAtLabel.replace("{at}", at) : label)}
      {offline && pending > 0 && " · "}
      {pending > 0 && pendingText}
    </p>
  );
}
