import { CURATED_EVENTS } from "./curated-events";
import { fetchTicketmasterEvents } from "./ticketmaster";
import { fetchMookhEvents } from "./mookh";
import { fetchTicketsasaEvents } from "./ticketsasa";
import type { KenyaEvent } from "./types";

/**
 * Single source of truth for the app. Merges curated events with live results
 * from Mookh, Ticketsasa and Ticketmaster, de-duplicates by title+date, and
 * sorts chronologically. Each source fails soft (returns []), so the map always
 * renders something.
 */
export async function getEvents(): Promise<KenyaEvent[]> {
  const [mookh, ticketsasa, ticketmaster] = await Promise.all([
    fetchMookhEvents(),
    fetchTicketsasaEvents(),
    fetchTicketmasterEvents(),
  ]);

  const seen = new Set<string>();
  const merged: KenyaEvent[] = [];
  // Only "what's coming up" — drops long-running programmes that started months
  // ago (common on Mookh) so the list reads as upcoming, not stale.
  const cutoff = Date.now() - 36 * 3600 * 1000;

  // Live sources first so they win de-duplication over curated entries.
  for (const e of [...mookh, ...ticketsasa, ...ticketmaster, ...CURATED_EVENTS]) {
    if (!e?.title || !e?.date) continue;
    const t = new Date(e.date).getTime();
    if (!Number.isFinite(t) || t < cutoff) continue;
    const key = `${e.title.toLowerCase().trim()}|${e.date.slice(0, 10)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(e);
  }

  return merged.sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );
}
