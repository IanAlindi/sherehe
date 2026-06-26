"use client";

import { useMemo, useState } from "react";
import { VENUES, venueOffer, type Venue } from "@/lib/venues";
import TableReserve from "./TableReserve";

const ksh = (n: number) => `KSh ${n.toLocaleString("en-KE")}`;

export default function NightlifeDirectory() {
  const areas = useMemo(
    () => ["All", ...Array.from(new Set(VENUES.map((v) => v.area)))],
    []
  );
  const [area, setArea] = useState("All");
  const list = area === "All" ? VENUES : VENUES.filter((v) => v.area === area);

  return (
    <>
      {/* Area filter */}
      <div className="no-scrollbar mb-7 flex gap-2 overflow-x-auto">
        {areas.map((a) => (
          <button
            key={a}
            onClick={() => setArea(a)}
            className={`eyebrow shrink-0 rounded-full border px-3.5 py-1.5 transition ${
              area === a
                ? "border-signal bg-signal text-ink"
                : "border-white/15 text-white/60 hover:text-white"
            }`}
          >
            {a}
          </button>
        ))}
      </div>

      {/* Venue grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((v) => (
          <VenueCard key={v.id} v={v} />
        ))}
      </div>
    </>
  );
}

function VenueCard({ v }: { v: Venue }) {
  return (
    <div className="flex flex-col rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition hover:border-signal/40 hover:bg-white/[0.05]">
      <div className="flex items-center justify-between">
        <span className="eyebrow text-signal">{v.area}</span>
        <span className="eyebrow text-white/40">from {ksh(v.from)}</span>
      </div>
      <h3 className="mt-3 font-serif text-2xl leading-tight text-white">{v.name}</h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-white/55">{v.blurb}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {v.tags.map((t) => (
          <span
            key={t}
            className="rounded-full border border-white/15 px-2 py-0.5 text-[0.62rem] text-white/70"
          >
            {t}
          </span>
        ))}
      </div>
      <div className="mt-4">
        <TableReserve
          title={v.name}
          whenLabel="Any night"
          offer={venueOffer(v)}
          tone="dark"
        />
      </div>
    </div>
  );
}
