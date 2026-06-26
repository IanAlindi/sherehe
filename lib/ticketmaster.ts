import type { EventCategory, KenyaEvent } from "./types";

const SEGMENT_TO_CATEGORY: Record<string, EventCategory> = {
  Music: "Concert",
  "Arts & Theatre": "Arts",
  Sports: "Sports",
  "Film": "Arts",
  Miscellaneous: "Festival",
};

interface TMImage {
  url: string;
  width: number;
  ratio?: string;
}

/**
 * Fetch live Kenyan events from the Ticketmaster Discovery API and normalise
 * them to our KenyaEvent shape. Returns [] when no key is set or on any error,
 * so the app always degrades gracefully to curated data.
 */
export async function fetchTicketmasterEvents(): Promise<KenyaEvent[]> {
  const key = process.env.TICKETMASTER_API_KEY;
  if (!key) return [];

  const url = new URL("https://app.ticketmaster.com/discovery/v2/events.json");
  url.searchParams.set("apikey", key);
  url.searchParams.set("countryCode", "KE");
  url.searchParams.set("sort", "date,asc");
  url.searchParams.set("size", "100");

  try {
    const res = await fetch(url, { next: { revalidate: 1800, tags: ["events"] } });
    if (!res.ok) return [];
    const data = await res.json();
    const events = data?._embedded?.events;
    if (!Array.isArray(events)) return [];

    return events
      .map((e: any): KenyaEvent | null => {
        const venue = e?._embedded?.venues?.[0];
        const loc = venue?.location;
        const lat = loc ? Number(loc.latitude) : NaN;
        const lng = loc ? Number(loc.longitude) : NaN;
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

        const segment = e?.classifications?.[0]?.segment?.name as string | undefined;
        const category: EventCategory =
          (segment && SEGMENT_TO_CATEGORY[segment]) || "Concert";

        const images: TMImage[] = Array.isArray(e?.images) ? e.images : [];
        const image = images
          .filter((i) => i.url)
          .sort((a, b) => (b.width || 0) - (a.width || 0))[0]?.url;

        const price = e?.priceRanges?.[0];

        return {
          id: `tm-${e.id}`,
          title: e.name,
          artist: e?._embedded?.attractions?.[0]?.name,
          category,
          description:
            e?.info || e?.pleaseNote || `${e.name} — live in Kenya. Tickets via Ticketmaster.`,
          date: e?.dates?.start?.dateTime || e?.dates?.start?.localDate,
          venue: venue?.name || "Venue TBA",
          city: venue?.city?.name || "Kenya",
          lat,
          lng,
          image,
          priceFrom: price ? Number(price.min) : undefined,
          priceTo: price ? Number(price.max) : undefined,
          currency: price?.currency || "KES",
          ticketUrl: e?.url,
          ticketVendor: "Ticketmaster",
          verified: true,
          source: "ticketmaster",
        };
      })
      .filter((e): e is KenyaEvent => e !== null);
  } catch {
    return [];
  }
}
