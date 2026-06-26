"use client";

import type { Venue } from "@/lib/venues";
import { venueOffer } from "@/lib/venues";
import TableReserve from "./TableReserve";

export default function VenueCard({
  venue,
  onClose,
}: {
  venue: Venue;
  onClose: () => void;
}) {
  return (
    <div className="pointer-events-auto w-full max-w-[420px] animate-fade-up overflow-hidden rounded-2xl border border-line bg-paper shadow-card lg:w-[340px]">
      <div className="flex items-start justify-between gap-3 p-4 pb-2">
        <div>
          <p className="eyebrow text-signal">Tables · {venue.area}</p>
          <h3 className="mt-1 font-serif text-xl leading-tight">{venue.name}</h3>
        </div>
        <button
          onClick={onClose}
          aria-label="Close"
          className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-line text-ink transition hover:bg-canvas"
        >
          ✕
        </button>
      </div>
      <div className="space-y-3 px-4 pb-4">
        <p className="text-sm leading-relaxed text-muted">{venue.blurb}</p>
        <div className="flex flex-wrap gap-1.5">
          {venue.tags.map((t) => (
            <span
              key={t}
              className="rounded-full border border-line px-2 py-0.5 text-[0.62rem] text-muted"
            >
              {t}
            </span>
          ))}
        </div>
        <TableReserve title={venue.name} whenLabel="Any night" offer={venueOffer(venue)} />
      </div>
    </div>
  );
}
