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

// Monochrome greys to match the black & white map — used as small list/label
// dots. Map pins are a single ink; gold marks selection.
export const CATEGORY_META: Record<
  EventCategory,
  { label: string; accent: string }
> = {
  Concert: { label: "Concert", accent: "#2A2A2A" },
  Festival: { label: "Festival", accent: "#454545" },
  Nightlife: { label: "Nightlife", accent: "#343434" },
  Comedy: { label: "Comedy", accent: "#565656" },
  Arts: { label: "Arts & Culture", accent: "#3D3D3D" },
  Food: { label: "Food & Drink", accent: "#4B4B4B" },
  Sports: { label: "Sports", accent: "#5A5A5A" },
};

export const MARKER_INK = "#1A1A1A";
export const MARKER_GOLD = "#B0894A";
