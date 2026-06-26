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

  // Only "what's coming up" — drops events that already happened (and the
  // long-running programmes that started months ago, common on Mookh) so the
  // feed always reads as upcoming. Re-evaluated on every revalidation, so
  // expired events fall off and new ones appear automatically each day.
  const cutoff = Date.now() - 36 * 3600 * 1000;
  const upcoming = (list: KenyaEvent[]) =>
    list.filter((e) => {
      if (!e?.title || !e?.date) return false;
      const t = new Date(e.date).getTime();
      return Number.isFinite(t) && t >= cutoff;
    });

  // Live sources carry the real event posters. Curated entries use stock imagery
  // and fixed dates, so they're only a fallback to keep the map from looking
  // empty if every live source fails.
  const live = [
    ...upcoming(mookh),
    ...upcoming(ticketsasa),
    ...upcoming(ticketmaster),
  ];
  const pool =
    live.length >= 6 ? live : [...live, ...upcoming(CURATED_EVENTS)];

  const seen = new Set<string>();
  const merged: KenyaEvent[] = [];
  for (const e of pool) {
    const key = `${e.title.toLowerCase().trim()}|${e.date.slice(0, 10)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(e);
  }

  return merged.sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );
}
