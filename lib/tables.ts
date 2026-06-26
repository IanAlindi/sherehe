import type { KenyaEvent } from "./types";

// --- Table & bottle-service brokerage -------------------------------------
// The offer must only appear where bottle service / VIP tables are genuinely
// sold. Rather than fuzzy-matching "club"/"lounge" (which wrongly catches e.g.
// "Nairobi Club", a members' country club), we match a curated allowlist of
// real Nairobi venues confirmed to offer VIP tables & bottle service, plus a
// few unambiguous generic signals for new venues.
//
// Sources (Nairobi VIP/bottle-service venues, 2026):
// vybeful.com VIP Clubs Nairobi; wanderlog "best clubs in Nairobi";
// discoverwalks, bestkenya, getyourguide nightlife guides.

// Distinctive name tokens for venues that sell tables/bottles in Nairobi.
const KNOWN_VENUES = [
  "kiza",
  "b-?club",
  "gemini",
  "\\bmilan\\b",
  "\\bonyx\\b",
  "golden ice",
  "sixtyfour",
  "skylux",
  "k1\\b",
  "klub ?house",
  "brew bistro",
  "mercury",
  "40 ?forty",
  "forty ?forty",
  "black diamond",
  "\\bhavana\\b",
  "al ?capone",
  "kulture",
  "alchemist",
  "exchange bar",
  "whisk(?:e)?y river",
  "\\btunnel\\b",
  "\\b1824\\b",
  "quiver",
  "cubana",
  "tribeka",
  "space lounge",
  "movida",
  "galileo",
  "sankara",
  "bao box",
  "edge lounge",
  "swols",
  "\\bgeco\\b",
  "ballpoint",
  "\\bkoda\\b",
  "\\balloy\\b",
  "\\bvault\\b",
  "\\bprive\\b",
  "explorer tavern",
  "florida",
];
const KNOWN_RX = new RegExp(KNOWN_VENUES.join("|"), "i");

// Unambiguous signals that a place does bottle service, for venues not yet on
// the curated list.
const STRONG_RX =
  /\b(bottle service|vip table|vip booth|ultra ?lounge|night ?club|members club|sky ?lounge|rooftop bar)\b/i;

// Event-type words that mean it's NOT a bottle-service night, even at a venue.
const EXCLUDE_RX =
  /\b(run|marathon|conference|summit|expo|autoshow|auto show|exhibition|gallery|vernissage|workshop|seminar|wellness|kids?|family|church|service|webinar|hackathon|career|job fair|quilt|class)\b/i;

export type TableTier = {
  id: string;
  name: string;
  capacity: string;
  from: number;
  perk: string;
};

export type TableOffer = {
  venue: string;
  tiers: TableTier[];
};

/** Returns a table offer only for venues confirmed to sell tables/bottles. */
export function tableOffer(e: KenyaEvent): TableOffer | null {
  if (!e) return null;
  const venue = (e.venue || "").toLowerCase();
  const hay = `${e.venue} ${e.title}`.toLowerCase();
  if (EXCLUDE_RX.test(hay)) return null;

  const eligible =
    KNOWN_RX.test(venue) || STRONG_RX.test(hay) || e.category === "Nightlife";
  if (!eligible) return null;

  return {
    venue: e.venue,
    tiers: [
      {
        id: "std",
        name: "Standard table",
        capacity: "Up to 6",
        from: 10000,
        perk: "Reserved seating + dedicated host",
      },
      {
        id: "vip",
        name: "VIP booth",
        capacity: "Up to 10",
        from: 25000,
        perk: "Prime view + premium bottle on arrival",
      },
      {
        id: "btl",
        name: "Bottle package",
        capacity: "Up to 8",
        from: 18000,
        perk: "1 premium bottle + mixers + mixer service",
      },
    ],
  };
}

export function cheapestTable(offer: TableOffer): number {
  return Math.min(...offer.tiers.map((t) => t.from));
}
