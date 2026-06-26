import { STANDARD_TIERS, type TableOffer } from "./tables";

// Curated Nairobi venues confirmed (2026 nightlife guides) to sell VIP tables /
// bottle service. Coordinates are approximate by neighbourhood and should be
// pinned exactly per venue at partner onboarding.
export type Venue = {
  id: string;
  name: string;
  area: string;
  lat: number;
  lng: number;
  tags: string[];
  blurb: string;
  from: number;
};

export const VENUES: Venue[] = [
  { id: "kiza", name: "Kiza Lounge", area: "Kilimani", lat: -1.2935, lng: 36.782, tags: ["Afro-fusion", "VVIP"], blurb: "Fine-dining lounge with VIP & VVIP sections and dedicated bottle service.", from: 18000 },
  { id: "b-club", name: "B-Club", area: "Kilimani", lat: -1.2923, lng: 36.7868, tags: ["Elite", "Bottle service"], blurb: "The city's premier upmarket nightclub — a beacon for Nairobi's elite.", from: 25000 },
  { id: "gemini", name: "Club Gemini", area: "Kilimani", lat: -1.296, lng: 36.7895, tags: ["VIP booths"], blurb: "Premier nightclub with dedicated VIP booths and bottle service.", from: 15000 },
  { id: "k1", name: "K1 Klubhouse", area: "Parklands", lat: -1.2628, lng: 36.8175, tags: ["Dining", "Live"], blurb: "Sprawling klubhouse — dining, dancing and bookable garden tables.", from: 12000 },
  { id: "brew", name: "Brew Bistro", area: "Westlands", lat: -1.2676, lng: 36.8083, tags: ["Rooftop", "Craft"], blurb: "Rooftop micro-brewery & gastropub atop Fortis Towers.", from: 12000 },
  { id: "alchemist", name: "The Alchemist", area: "Westlands", lat: -1.2659, lng: 36.8036, tags: ["Courtyard", "Live"], blurb: "Iconic courtyard venue with bookable lounge sections.", from: 10000 },
  { id: "mercury", name: "Mercury Lounge", area: "Westlands", lat: -1.2575, lng: 36.803, tags: ["Lounge"], blurb: "Upscale lounge with reserved seating and bottle menus.", from: 12000 },
  { id: "skylux", name: "Skylux Lounge", area: "Hurlingham", lat: -1.2978, lng: 36.786, tags: ["Disco", "Bar"], blurb: "Premier bar & disco — energetic nights with table service.", from: 12000 },
  { id: "40forty", name: "40Forty Lounge", area: "Westlands", lat: -1.268, lng: 36.8052, tags: ["High-end"], blurb: "High-end lounge catering to a premium crowd.", from: 18000 },
  { id: "havana", name: "Havana", area: "Westlands", lat: -1.2683, lng: 36.805, tags: ["Latin", "Lounge"], blurb: "Woodvale Grove staple with reserved booths.", from: 10000 },
  { id: "onyx", name: "Onyx Lounge", area: "Westlands", lat: -1.267, lng: 36.806, tags: ["VIP", "Live"], blurb: "Live music & VIP service in the heart of Westlands.", from: 15000 },
  { id: "sixtyfour", name: "Sixtyfour", area: "Westlands", lat: -1.2666, lng: 36.8068, tags: ["VIP"], blurb: "Stylish Westlands club with VIP sections.", from: 15000 },
  { id: "exchange", name: "Exchange Bar", area: "CBD", lat: -1.2846, lng: 36.8215, tags: ["After-work"], blurb: "Kimathi Street favourite with reservable tables.", from: 8000 },
  { id: "whiskey-river", name: "Whiskey River", area: "Ridgeways", lat: -1.2185, lng: 36.844, tags: ["Lounge", "Whisky"], blurb: "Kiambu Road lounge with private booths.", from: 12000 },
  { id: "1824", name: "1824", area: "Lang'ata", lat: -1.336, lng: 36.746, tags: ["Whisky", "Garden"], blurb: "Lang'ata whisky bar & garden with bottle service.", from: 12000 },
  { id: "geco", name: "Geco Cafe", area: "Westlands", lat: -1.264, lng: 36.802, tags: ["Live music"], blurb: "Live-music haunt with bookable front tables.", from: 8000 },
  { id: "ballpoint", name: "Ballpoint Social Club", area: "Kilimani", lat: -1.292, lng: 36.79, tags: ["Social", "Sports"], blurb: "Social club with karaoke, sports screens and table service.", from: 8000 },
  { id: "koda", name: "KODA", area: "Kilimani", lat: -1.295, lng: 36.786, tags: ["Live", "House"], blurb: "Intimate live-music & house venue on Wood Avenue.", from: 10000 },
];

export function venueOffer(v: Venue): TableOffer {
  return { venue: v.name, tiers: STANDARD_TIERS };
}
