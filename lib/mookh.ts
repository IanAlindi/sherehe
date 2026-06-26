import type { EventCategory, KenyaEvent } from "./types";

const MOOKH_API = "https://api.mookh.com/stores/event/public/";

function mapCategory(name: string | undefined): EventCategory {
  const s = (name || "").toLowerCase();
  if (/comedy|stand.?up/.test(s)) return "Comedy";
  if (/festival|carnival/.test(s)) return "Festival";
  if (/night|party|club|rave|dj/.test(s)) return "Nightlife";
  if (/art|culture|theatre|theater|exhibit|film/.test(s)) return "Arts";
  if (/food|dining|drink|wine|culinary/.test(s)) return "Food";
  if (/sport|run|fitness|marathon|rugby|football/.test(s)) return "Sports";
  return "Concert";
}

/** Mookh stores lat/lng in swapped fields; pick by Kenyan coordinate range. */
function pickCoords(a: unknown, b: unknown): { lat: number; lng: number } | null {
  const vals = [Number(a), Number(b)].filter((v) => Number.isFinite(v));
  const lat = vals.find((v) => v >= -6 && v <= 6);
  const lng = vals.find((v) => v >= 32 && v <= 43);
  if (lat === undefined || lng === undefined) return null;
  return { lat, lng };
}

function stripHtml(html: string | undefined): string {
  if (!html) return "";
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Live events from Mookh's public API. Returns [] on any error so the app
 * always degrades gracefully to curated data.
 */
export async function fetchMookhEvents(): Promise<KenyaEvent[]> {
  try {
    const now = Date.now();
    const out: KenyaEvent[] = [];

    // First two pages is plenty for a live map; each holds ~20.
    // Page through the whole public listing (≈117 events, 20/page) so the map
    // shows as many real, upcoming events as possible.
    for (let page = 1; page <= 10; page++) {
      const res = await fetch(`${MOOKH_API}?page=${page}`, {
        headers: { Accept: "application/json", "User-Agent": "Mozilla/5.0" },
        next: { revalidate: 1800, tags: ["events"] },
      });
      if (!res.ok) break;
      const data = await res.json();
      const results = Array.isArray(data?.results) ? data.results : [];
      if (!results.length) break;

      for (const e of results) {
        if (e?.country && e.country !== "KE") continue;
        if (e?.is_published === false || e?.is_active === false) continue;

        const coords = pickCoords(e?.latitude, e?.longitude);
        if (!coords) continue;

        const end = e?.end_date ? Date.parse(e.end_date) : NaN;
        const start = e?.start_date ? Date.parse(e.start_date) : NaN;
        // Skip events that have fully ended.
        if (Number.isFinite(end) && end < now) continue;
        if (!Number.isFinite(start)) continue;

        const desc = stripHtml(e?.event_description).slice(0, 220);

        out.push({
          id: `mookh-${e.slug || e.id}`,
          title: e.event_name,
          category: mapCategory(e?.category_name),
          description:
            desc || `${e.event_name} — tickets via Mookh.`,
          date: e.start_date,
          endDate: e?.end_date || undefined,
          venue: e?.event_venue || "Venue TBA",
          city: e?.event_venue || "Kenya",
          lat: coords.lat,
          lng: coords.lng,
          image: e?.event_poster || undefined,
          priceFrom: e?.is_free ? 0 : undefined,
          currency: e?.currency || "KES",
          ticketUrl:
            e?.shortened_url ||
            e?.frontend_link ||
            `https://mookh.com/event/${e?.slug}/`,
          ticketVendor: "Mookh",
          verified: true,
          source: "mookh",
        });
      }
      if (!data?.next) break; // no more pages
    }
    return out;
  } catch {
    return [];
  }
}
