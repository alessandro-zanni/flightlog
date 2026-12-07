import type { NextConfig } from "next";

// ponytail: 'unsafe-inline' scripts instead of nonces, which would make every page dynamic and
// undo cacheComponents; switch to nonces (or experimental SRI) if the app ever renders untrusted HTML.
// cartocdn serves the globe's style, tiles, sprites and glyphs; maplibre runs in a module worker.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data: https://*.cartocdn.com",
  "connect-src 'self' https://*.cartocdn.com",
  "worker-src 'self' blob:",
  "font-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  async headers() {
    return [
      { source: "/(.*)", headers: [{ key: "Content-Security-Policy", value: csp }] },
      // The service worker must never come from a cache, or an update never reaches the phone.
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }] },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
