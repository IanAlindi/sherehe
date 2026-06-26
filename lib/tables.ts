import type { KenyaEvent } from "./types";

// --- Table & bottle-service brokerage -------------------------------------
// Only nightlife-style events at venues that actually sell tables should show
// a "Reserve a table" offer — never a daytime run, autoshow, conference or
// gallery opening.

// Known Nairobi table/bottle venues (launch partners) + generic nightlife cues.
const VENUE_RX =
  /\b(kiza|b-?club|skylux|quiver|the vault|alchemist|koda|geco|sabina|brew bistro|17 again|kitatu|tao|nyumba|space ?lounge|club|lounge|rooftop|roof ?top|ultra ?lounge|night ?club|terrace|sky ?bar|speakeasy|gardens?|cabana|members)\b/i;

// Words that signal it is NOT a bottle-service night even if at a venue.
const EXCLUDE_RX = /\b(run|marathon|conference|summit|expo|autoshow|auto show|exhibition|gallery|workshop|seminar|wellness|kids?|family|church|service|webinar|hackathon|career|job fair)\b/i;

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

/** Returns a table offer for nightlife-relevant events, or null otherwise. */
export function tableOffer(e: KenyaEvent): TableOffer | null {
  if (!e) return null;
  if (e.category === "Sports" || e.category === "Arts") return null;

  const hay = `${e.venue} ${e.title}`.toLowerCase();
  if (EXCLUDE_RX.test(hay)) return null;

  const venueLike = VENUE_RX.test(hay);
  const nightHour = (() => {
    const d = new Date(e.date);
    const h = isNaN(d.getTime()) ? -1 : d.getHours();
    return h === -1 || h >= 18 || h < 4; // evening / late
  })();

  // Eligible when it's nightlife, or an evening show at a venue that has tables.
  const eligible =
    e.category === "Nightlife" ||
    (venueLike && nightHour && (e.category === "Concert" || e.category === "Comedy" || e.category === "Festival"));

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
