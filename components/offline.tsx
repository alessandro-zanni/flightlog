"use client";

import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";

// The pages saved on every online open, so they open offline too (the flight list links the rest).
const WARM = ["/"];

// Empties the offline copy: on sign-out.
export function clearOfflineCopy() {
  navigator.serviceWorker?.controller?.postMessage({ type: "clear" });
  return globalThis.caches?.delete("pages");
}

// Registers the service worker (public/sw.js) and, offline, says so with the date of the copy on
// screen. Quiet muted text: being offline is not a failure. Strings come from the server layout,
// since lib/i18n reads request headers and cannot run here.
export function Offline({ locale, label, savedAtLabel }: Readonly<{ locale: Locale; label: string; savedAtLabel: string }>) {
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").then(() => {
      if (navigator.onLine) WARM.filter((p) => p !== location.pathname).forEach((p) => fetch(p, { headers: { accept: "text/html" } }).catch(() => {}));
    });

    const update = () => {
      setOffline(!navigator.onLine);
      caches
        .match(location.href, { cacheName: "pages" })
        .then((res) => setSavedAt(res?.headers.get("x-saved-at") ?? null));
    };
    update();
    addEventListener("online", update);
    addEventListener("offline", update);
    return () => {
      removeEventListener("online", update);
      removeEventListener("offline", update);
    };
  }, []);

  if (!offline) return null;
  const at = savedAt
    ? new Date(savedAt).toLocaleString(locale === "it" ? "it-IT" : "en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
    : null;
  return (
    <p role="status" className="px-4 pt-2 text-center text-sm text-muted">
      {at ? savedAtLabel.replace("{at}", at) : label}
    </p>
  );
}
