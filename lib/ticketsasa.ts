import type { EventCategory, KenyaEvent } from "./types";
import { geocodeKenya, cityFromLocation } from "./geo";

const LISTING_URL = "https://www.ticketsasa.com/events/listing/upcoming";

const MONTHS: Record<string, number> = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
  jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
};

function mapCategory(name: string | undefined): EventCategory {
  const s = (name || "").toLowerCase();
  if (/comedy|stand.?up/.test(s)) return "Comedy";
  if (/festival|carnival|fest\b/.test(s)) return "Festival";
  if (/night|party|club|rave|\bdj\b|lounge/.test(s)) return "Nightlife";
  if (/art|culture|theatre|theater|exhibit|film|gala|awards/.test(s))
    return "Arts";
  if (/food|dining|drink|wine|cheese|culinary|brunch/.test(s)) return "Food";
  if (/sport|run\b|fitness|marathon|rugby|football|derby|race/.test(s))
    return "Sports";
  return "Concert";
}

/** "Sun 08 Nov 2026 07:00 AM" -> ISO string in East Africa Time. */
function parseStartAt(raw: string | undefined): string | null {
  if (!raw) return null;
  const m = raw.match(
    /(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})\s+(\d{1,2}):(\d{2})\s*(AM|PM)?/i
  );
  if (!m) return null;
  const [, d, mon, y, hh, mm, ap] = m;
  const month = MONTHS[mon.toLowerCase()];
  if (month === undefined) return null;
  let hour = Number(hh);
  if (ap) {
    const upper = ap.toUpperCase();
    if (upper === "PM" && hour < 12) hour += 12;
    if (upper === "AM" && hour === 12) hour = 0;
  }
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${y}-${pad(month + 1)}-${pad(Number(d))}T${pad(hour)}:${mm}:00+03:00`;
}

// devalue unflatten — Nuxt ships SSR state as an index-referenced flat array.
function unflatten(values: unknown[]): unknown {
  const hydrated = new Array(values.length);
  const seen = new Array(values.length).fill(false);
  function hydrate(index: number): unknown {
    if (index < 0) return undefined;
    if (seen[index]) return hydrated[index];
    const value = values[index] as any;
    if (!value || typeof value !== "object") {
      hydrated[index] = value;
      seen[index] = true;
      return value;
    }
    if (Array.isArray(value)) {
      if (typeof value[0] === "string") {
        if (value[0] === "Date") return (hydrated[index] = new Date(value[1]));
        // Reactive/Ref/etc. wrap a single reference.
        return (hydrated[index] = hydrate(value[1]));
      }
      const arr: unknown[] = [];
      hydrated[index] = arr;
      seen[index] = true;
      for (const i of value) arr.push(hydrate(i as number));
      return arr;
    }
    const obj: Record<string, unknown> = {};
    hydrated[index] = obj;
    seen[index] = true;
    for (const k in value) obj[k] = hydrate(value[k] as number);
    return obj;
  }
  return hydrate(0);
}

function collectEvents(root: unknown): any[] {
  const found = new Map<string, any>();
  const stack = [root];
  const visited = new Set<unknown>();
  while (stack.length) {
    const node: any = stack.pop();
    if (!node || typeof node !== "object") continue;
    if (visited.has(node)) continue;
    visited.add(node);
    if (Array.isArray(node)) {
      for (const v of node) stack.push(v);
      continue;
    }
    const keys = Object.keys(node);
    if (keys.includes("slug_name") && keys.includes("start_at")) {
      found.set(node.slug_name || node.id, node);
    }
    for (const k of keys) stack.push(node[k]);
  }
  return [...found.values()];
}

function priceRange(
  ticketTypes: any
): { from?: number; to?: number } {
  if (!Array.isArray(ticketTypes)) return {};
  const prices = ticketTypes
    .map((t) => Number(t?.price))
    .filter((p) => Number.isFinite(p) && p > 0);
  if (!prices.length) return {};
  return { from: Math.min(...prices), to: Math.max(...prices) };
}

/**
 * Live events scraped from Ticketsasa's SSR payload. Returns [] on any error
 * so the app always degrades gracefully to curated data.
 */
export async function fetchTicketsasaEvents(): Promise<KenyaEvent[]> {
  try {
    const res = await fetch(LISTING_URL, {
      headers: { "User-Agent": "Mozilla/5.0", Accept: "text/html" },
      next: { revalidate: 1800, tags: ["events"] },
    });
    if (!res.ok) return [];
    const html = await res.text();

    const m = html.match(
      /<script[^>]*id="__NUXT_DATA__"[^>]*>([\s\S]*?)<\/script>/
    );
    if (!m) return [];
    const flat = JSON.parse(m[1]) as unknown[];
    const root = unflatten(flat);
    const raw = collectEvents(root);

    const now = Date.now();
    const out: KenyaEvent[] = [];
    for (const e of raw) {
      const date = parseStartAt(e?.start_at);
      if (!date) continue;
      if (Date.parse(date) < now - 86_400_000) continue; // drop past events

      const coords = geocodeKenya(e?.loc, e?.slug_name || e?.id || e?.name);
      if (!coords) continue;

      const { from, to } = priceRange(e?.ticket_types);
      const venue = (e?.loc || "").split(",")[0]?.trim() || "Venue TBA";

      out.push({
        id: `ts-${e.slug_name || e.id}`,
        title: e.name,
        category: mapCategory(e?.name),
        description: `${e.name} — tickets via Ticketsasa.`,
        date,
        venue,
        city: cityFromLocation(e?.loc),
        lat: coords.lat,
        lng: coords.lng,
        image: e?.main_image || undefined,
        priceFrom: e?.is_free ? 0 : from,
        priceTo: e?.is_free ? 0 : to,
        currency: e?.currency || "KES",
        ticketUrl: `https://www.ticketsasa.com/events/${e?.slug_name}`,
        ticketVendor: "Ticketsasa",
        verified: true,
        source: "ticketsasa",
      });
    }
    return out;
  } catch {
    return [];
  }
}
