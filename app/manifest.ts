import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Sherehe — Kenya's live events, mapped",
    short_name: "Sherehe",
    description:
      "A map-first guide to concerts, festivals, nightlife and fun events near you across Kenya — with verified ticket links.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#141414",
    categories: ["events", "entertainment", "lifestyle"],
    icons: [
      { src: "/api/appicon?s=192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/api/appicon?s=512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/api/appicon?s=512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
