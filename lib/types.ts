export type EventCategory =
  | "Concert"
  | "Festival"
  | "Nightlife"
  | "Comedy"
  | "Arts"
  | "Food"
  | "Sports";

export interface KenyaEvent {
  id: string;
  title: string;
  artist?: string;
  category: EventCategory;
  description: string;
  /** ISO start datetime */
  date: string;
  endDate?: string;
  venue: string;
  city: string;
  lat: number;
  lng: number;
  image?: string;
  priceFrom?: number;
  priceTo?: number;
  currency: string; // "KES"
  ticketUrl?: string;
  ticketVendor?: string; // Mookh, Ticketsasa, Eventbrite...
  verified: boolean;
  source: "curated" | "ticketmaster" | "mookh" | "ticketsasa";
}

export interface NewsItem {
  id: string;
  title: string;
  link: string;
  source: string;
  publishedAt?: string;
  summary?: string;
}

// Muted, editorial tones — used only as small accents (list dots, labels).
// Map pins are a single dark ink for a calm, premium read; gold marks selection.
export const CATEGORY_META: Record<
  EventCategory,
  { label: string; accent: string }
> = {
  Concert: { label: "Concert", accent: "#4A6178" },
  Festival: { label: "Festival", accent: "#9C7B3E" },
  Nightlife: { label: "Nightlife", accent: "#4A4668" },
  Comedy: { label: "Comedy", accent: "#4A6B5E" },
  Arts: { label: "Arts & Culture", accent: "#6E5644" },
  Food: { label: "Food & Drink", accent: "#7A5A3F" },
  Sports: { label: "Sports", accent: "#3F5566" },
};

export const MARKER_INK = "#211C18";
export const MARKER_GOLD = "#B0894A";
