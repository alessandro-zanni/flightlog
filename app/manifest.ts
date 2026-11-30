import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Flightlog",
    short_name: "Flightlog",
    description: "Personal flight history",
    start_url: "/",
    display: "standalone",
    background_color: "#dfe6ea",
    theme_color: "#dfe6ea",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      // The mark stays inside the 80% safe zone of its own file (scripts/icons.ts).
      { src: "/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
