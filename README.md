# Sherehe — Kenya's live events, mapped

A premium, map-first guide to **concerts, festivals, nightlife, comedy and fun
events across Kenya** — with locations, details, verified ticket links and live
prices. Inspired by editorial, luxury map experiences: a cream illustrated
canvas, red signal markers that expand into detail cards, serif display
typography and large editorial stat numerals.

![cream editorial map UI](https://via.placeholder.com/1) <!-- replace with a real screenshot -->

## Features

- **Interactive map** (MapLibre GL) recoloured to a warm, illustrated cream
  style. Markers are sized by ticket price and coloured by category.
- **Verified tickets & prices** — every event links to the actual Kenyan ticket
  vendor (Mookh, Ticketsasa, Eventbrite, Ticketmaster) with price ranges in KES.
- **Live data, gracefully** — merges the live **Ticketmaster Discovery API**
  (`countryCode=KE`) on top of a curated dataset of real Kenyan events. No API
  key? It runs perfectly on the curated set.
- **Live news wire** — a ticker of Kenyan entertainment/event headlines pulled
  from RSS feeds, lightly filtered to event-related stories.
- **Filter & search** by category, artist, venue or city.

## Tech

- Next.js 15 (App Router) · React 19 · TypeScript
- Tailwind CSS · Fraunces + Inter (next/font)
- MapLibre GL JS with CARTO Positron vector tiles (no map token required)

## Getting started

```bash
npm install
npm run dev          # http://localhost:3000
```

### Optional: live data & news

Copy the example env file and add keys:

```bash
cp .env.local.example .env.local
```

| Variable               | Purpose                                                                 |
| ---------------------- | ----------------------------------------------------------------------- |
| `TICKETMASTER_API_KEY` | Free key from https://developer.ticketmaster.com — merges live KE events |
| `NEWS_FEEDS`           | Comma-separated RSS URLs (defaults to a built-in Kenyan set)            |

When `TICKETMASTER_API_KEY` is set, the nav shows **“Live + curated”**;
otherwise **“Curated feed”**.

## Project structure

```
app/
  page.tsx            # server component — fetches events + news
  api/events/route.ts # JSON endpoint (curated + live, merged & sorted)
  api/news/route.ts   # JSON endpoint (Kenyan entertainment RSS)
components/
  Experience.tsx      # client orchestrator: nav, rail, filters, stats
  MapView.tsx         # MapLibre map, cream recolour, markers, fly-to
  EventDetailCard.tsx # expanding marker pop-up card
  NewsTicker.tsx      # live news marquee
lib/
  types.ts            # KenyaEvent / NewsItem / category metadata
  curated-events.ts   # real Kenyan events (venues, coords, vendors)
  ticketmaster.ts     # live Discovery API → KenyaEvent
  events.ts           # merge + de-dupe + sort
  news.ts             # RSS fetch + parse + filter
  format.ts           # price / date helpers
```

## Notes

- Curated events are representative sample listings — confirm exact dates and
  prices on the linked vendor before relying on them.
- To deploy on Vercel, push the repo and set `TICKETMASTER_API_KEY` in the
  project's environment variables.
