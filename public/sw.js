// Offline copy, read only: the pages already rendered and the build assets they use.
// Pages go network first and are saved on every good response; offline, the saved copy answers,
// stamped with `x-saved-at` for the offline line (components/offline.tsx). Everything else is
// untouched: the globe's cartocdn tiles are not cached, so offline only the SVG map shows.
// ponytail: the static cache grows by one build per deploy; bump VERSION to empty it.
const VERSION = "v1";
const STATIC = `static-${VERSION}`;
const PAGES = "pages";
const SKIP = ["/api/", "/login", "/oauth/"];

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== STATIC && k !== PAGES).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// A save still in flight at sign-out (a warm-up fetch) must not bring the copy back.
let clearedAt = 0;

self.addEventListener("message", (event) => {
  if (event.data?.type !== "clear") return;
  clearedAt = Date.now();
  event.waitUntil(caches.delete(PAGES));
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin) return;

  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(cacheFirst(request));
    return;
  }
  // A navigation, or the warm-up fetch of a page (an HTML request). RSC fetches carry `_rsc`.
  const isPage = request.mode === "navigate" || request.headers.get("accept")?.includes("text/html");
  if (isPage && !url.searchParams.has("_rsc") && !SKIP.some((p) => url.pathname.startsWith(p))) {
    event.respondWith(networkFirst(event));
  }
});

async function cacheFirst(request) {
  const hit = await caches.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok) (await caches.open(STATIC)).put(request, res.clone());
  return res;
}

async function networkFirst(event) {
  const { request } = event;
  try {
    const startedAt = Date.now();
    const res = await fetch(request);
    // A redirect means no session (to /login): never save it over a good copy. The page streams
    // to the browser meanwhile; the copy is saved once the whole body has arrived.
    if (res.ok && !res.redirected) event.waitUntil(save(request.url, res.clone(), startedAt));
    return res;
  } catch {
    return (await caches.match(request.url, { cacheName: PAGES })) ?? offlinePage();
  }
}

async function save(url, res, startedAt) {
  const body = await res.blob();
  if (startedAt <= clearedAt) return;
  const headers = new Headers(res.headers);
  headers.set("x-saved-at", new Date().toISOString());
  const copy = new Response(body, { status: res.status, headers });
  await (await caches.open(PAGES)).put(url, copy);
  await saveAssets(await body.text());
}

// The build files a saved page needs (its JS chunks, CSS, fonts): a page saved by the warm-up was
// never opened, so without these it would show offline but never come alive.
async function saveAssets(html) {
  const cache = await caches.open(STATIC);
  const paths = new Set(html.match(/\/_next\/static\/[^"'\\\s)]+/g) ?? []);
  await Promise.all(
    [...paths].map(async (path) => {
      if (await cache.match(path)) return;
      const res = await fetch(path).catch(() => null);
      if (res?.ok) await cache.put(path, res);
    }),
  );
}

function offlinePage() {
  const it = navigator.language.toLowerCase().startsWith("it");
  const text = it
    ? "Sei offline e questa pagina non è ancora stata salvata. Si salva la prima volta che la apri con la rete."
    : "You are offline and this page has not been saved yet. It is saved the first time you open it online.";
  return new Response(
    `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline</title><body style="font:16px system-ui;padding:3rem 1.5rem;color:#6a625c;background:#dfe6ea"><p>${text}</p><p><a href="/">${it ? "Torna ai voli" : "Back to flights"}</a></p></body>`,
    { status: 503, headers: { "content-type": "text/html; charset=utf-8" } },
  );
}
