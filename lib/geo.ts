// Lightweight gazetteer for placing Kenyan events that only ship a textual
// venue/city (e.g. Ticketsasa's "KICC, Nairobi, Kenya"). We match known venues
// first, then towns, and apply a small deterministic jitter so several events
// in the same place fan out instead of stacking on one pixel.

type Coord = { lat: number; lng: number };

// Specific venues (checked first) — keyed by a lowercase substring.
const VENUES: Record<string, Coord> = {
  kicc: { lat: -1.2889, lng: 36.8253 },
  carnivore: { lat: -1.3331, lng: 36.7972 },
  "uhuru gardens": { lat: -1.3023, lng: 36.7918 },
  "two rivers": { lat: -1.2073, lng: 36.8046 },
  "ngong racecourse": { lat: -1.3003, lng: 36.7783 },
  sarit: { lat: -1.2603, lng: 36.8027 },
  "village market": { lat: -1.2316, lng: 36.8047 },
  "the alchemist": { lat: -1.2683, lng: 36.8016 },
  westlands: { lat: -1.2674, lng: 36.8108 },
  "argyle grand": { lat: -1.3457, lng: 36.9176 },
  novotel: { lat: -1.2667, lng: 36.806 },
  kasarani: { lat: -1.2226, lng: 36.8964 },
};

// Towns / counties (checked after venues).
const TOWNS: Record<string, Coord> = {
  nairobi: { lat: -1.2864, lng: 36.8172 },
  mombasa: { lat: -4.0435, lng: 39.6682 },
  kisumu: { lat: -0.0917, lng: 34.768 },
  nakuru: { lat: -0.3031, lng: 36.08 },
  eldoret: { lat: 0.5143, lng: 35.2698 },
  nyeri: { lat: -0.4201, lng: 36.9476 },
  thika: { lat: -1.0333, lng: 37.0693 },
  naivasha: { lat: -0.7172, lng: 36.4314 },
  diani: { lat: -4.3174, lng: 39.5773 },
  malindi: { lat: -3.2192, lng: 40.1169 },
  kilifi: { lat: -3.6305, lng: 39.8499 },
  watamu: { lat: -3.3526, lng: 40.0202 },
  machakos: { lat: -1.5167, lng: 37.2634 },
  kakamega: { lat: 0.2827, lng: 34.7519 },
  kericho: { lat: -0.3669, lng: 35.2831 },
  nanyuki: { lat: 0.0167, lng: 37.0731 },
  kisii: { lat: -0.6817, lng: 34.7667 },
  meru: { lat: 0.0463, lng: 37.6559 },
  lamu: { lat: -2.2717, lng: 40.902 },
  maralal: { lat: 1.0968, lng: 36.6986 },
  samburu: { lat: 1.0968, lng: 36.6986 },
  marsabit: { lat: 2.3344, lng: 37.9908 },
  turkana: { lat: 3.1167, lng: 35.6 },
  garissa: { lat: -0.4536, lng: 39.6401 },
  kajiado: { lat: -1.852, lng: 36.7762 },
  kitengela: { lat: -1.4747, lng: 36.9559 },
  karen: { lat: -1.3192, lng: 36.7085 },
};

/** Deterministic small offset (~±2km) from a string key, so co-located
 * events separate without moving across town. */
function jitter(key: string): Coord {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) | 0;
  const a = ((h % 1000) / 1000 - 0.5) * 0.03;
  const b = (((h >> 10) % 1000) / 1000 - 0.5) * 0.03;
  return { lat: a, lng: b };
}

/**
 * Resolve a free-text location to coordinates, or null if we can't recognise
 * any Kenyan place in it (so we never drop a random pin in the ocean).
 */
export function geocodeKenya(
  location: string | undefined,
  seed: string
): Coord | null {
  if (!location) return null;
  const s = location.toLowerCase();
  let base: Coord | null = null;

  for (const [name, c] of Object.entries(VENUES)) {
    if (s.includes(name)) {
      base = c;
      break;
    }
  }
  if (!base) {
    for (const [name, c] of Object.entries(TOWNS)) {
      if (s.includes(name)) {
        base = c;
        break;
      }
    }
  }
  if (!base) return null;

  const j = jitter(seed);
  return { lat: base.lat + j.lat, lng: base.lng + j.lng };
}

/** Pull a human city label out of a "Venue, City, Country" string. */
export function cityFromLocation(location: string | undefined): string {
  if (!location) return "Kenya";
  const parts = location
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  // Drop a trailing "Kenya"
  const clean = parts.filter((p) => !/^kenya$/i.test(p));
  for (const [name] of Object.entries(TOWNS)) {
    const hit = clean.find((p) => p.toLowerCase().includes(name));
    if (hit) return hit;
  }
  return clean[clean.length - 1] || "Kenya";
}
