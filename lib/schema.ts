import type { KenyaEvent } from "./types";
import type { Venue } from "./venues";

// JSON-LD structured data so Google can surface events in its event carousel
// and rich results. Required per Google: name, startDate, location; offers
// must carry plain-number price + ISO-4217 priceCurrency; eventStatus is
// strongly recommended.

export function eventsJsonLd(events: KenyaEvent[], siteUrl: string) {
  return {
    "@context": "https://schema.org",
    "@graph": events.slice(0, 50).map((e) => ({
      "@type": "Event",
      name: e.title,
      startDate: e.date,
      ...(e.endDate ? { endDate: e.endDate } : {}),
      eventStatus: "https://schema.org/EventScheduled",
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      description: e.description,
      ...(e.image ? { image: [e.image] } : {}),
      location: {
        "@type": "Place",
        name: e.venue,
        address: {
          "@type": "PostalAddress",
          addressLocality: e.city,
          addressCountry: "KE",
        },
        geo: {
          "@type": "GeoCoordinates",
          latitude: e.lat,
          longitude: e.lng,
        },
      },
      ...(e.ticketUrl
        ? {
            offers: {
              "@type": "Offer",
              url: e.ticketUrl,
              price: e.priceFrom ?? 0,
              priceCurrency: e.currency || "KES",
              availability: "https://schema.org/InStock",
            },
          }
        : {}),
      organizer: {
        "@type": "Organization",
        name: e.ticketVendor || "Sherehe",
        url: siteUrl,
      },
      url: `${siteUrl}/?event=${encodeURIComponent(e.id)}`,
    })),
  };
}

export function venuesJsonLd(venues: Venue[], siteUrl: string) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Nairobi nightlife — VIP tables & bottle service",
    itemListElement: venues.map((v, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "NightClub",
        name: v.name,
        description: v.blurb,
        address: {
          "@type": "PostalAddress",
          addressLocality: `${v.area}, Nairobi`,
          addressCountry: "KE",
        },
        geo: { "@type": "GeoCoordinates", latitude: v.lat, longitude: v.lng },
        priceRange: `KES ${v.from.toLocaleString("en-KE")}+`,
        url: `${siteUrl}/nightlife`,
      },
    })),
  };
}
