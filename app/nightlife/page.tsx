import type { Metadata } from "next";
import Link from "next/link";
import NightlifeDirectory from "@/components/NightlifeDirectory";
import { VENUES } from "@/lib/venues";
import { venuesJsonLd } from "@/lib/schema";

const SITE_URL = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";

export const metadata: Metadata = {
  title: "Nairobi Nightlife — Reserve a table | Sherehe",
  description:
    "Skip the queue. Book VIP tables & bottle service at Nairobi's best clubs and lounges — Kiza, B-Club, K1 Klubhouse, Brew Bistro and more — through Sherehe.",
  openGraph: {
    title: "Nairobi Nightlife — Reserve the table. Skip the queue.",
    description:
      "VIP tables & bottle service at Nairobi's best clubs, confirmed and held by Sherehe.",
    images: [
      {
        url: `/api/og?title=${encodeURIComponent("Reserve the table. Skip the queue.")}&meta=${encodeURIComponent("VIP tables · bottle service · Nairobi's best clubs")}`,
        width: 1200,
        height: 630,
      },
    ],
  },
};

export default function NightlifePage() {
  return (
    <div className="min-h-[100dvh] bg-ink text-paper">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(venuesJsonLd(VENUES, SITE_URL)),
        }}
      />
      {/* Top bar */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-white/10 bg-ink/80 px-5 py-3 backdrop-blur">
        <Link href="/" className="eyebrow flex items-center gap-2 text-white/60 transition hover:text-white">
          <span>←</span> Map
        </Link>
        <div className="flex items-baseline gap-2">
          <span className="font-serif text-xl font-semibold tracking-tight">Sherehe</span>
          <span className="eyebrow rounded bg-signal px-1.5 py-0.5 text-[0.55rem] text-ink">
            NIGHTLIFE
          </span>
        </div>
        <span className="eyebrow hidden text-white/40 sm:block">Nairobi</span>
      </header>

      <main className="mx-auto max-w-6xl px-5 pb-24 pt-12 sm:pt-16">
        {/* Hero */}
        <section className="mb-10 max-w-2xl">
          <p className="eyebrow text-signal">Nairobi after dark</p>
          <h1 className="mt-3 font-serif text-[2.6rem] leading-[1.04] tracking-tight sm:text-6xl">
            Reserve the table.
            <br />
            Skip the queue.
          </h1>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-white/55">
            VIP tables and bottle service at the city's best clubs and lounges —
            confirmed and held by Sherehe. Pick your spot, split the bill on
            M-Pesa, walk straight in.
          </p>
          <div className="mt-6 flex flex-wrap gap-6 text-sm text-white/50">
            <span>
              <b className="font-serif text-2xl text-white">{VENUES.length}</b> venues
            </span>
            <span>
              <b className="font-serif text-2xl text-white">3</b> table tiers
            </span>
            <span>
              <b className="font-serif text-2xl text-white">M-Pesa</b> split-pay
            </span>
          </div>
        </section>

        <NightlifeDirectory />

        <p className="mt-12 max-w-xl text-xs leading-relaxed text-white/35">
          Pricing is indicative and confirmed by each venue on request. Sherehe
          brokers your reservation — we don't sell tickets, we get you the table.
        </p>
      </main>
    </div>
  );
}
