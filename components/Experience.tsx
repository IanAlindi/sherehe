"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import {
  CATEGORY_META,
  type EventCategory,
  type KenyaEvent,
  type NewsItem,
} from "@/lib/types";
import { formatDate, formatPrice, relativeFromNow } from "@/lib/format";
import { thumb } from "@/lib/img";
import { tableOffer } from "@/lib/tables";
import EventDetailCard from "./EventDetailCard";
import NewsTicker from "./NewsTicker";
import BottomSheet from "./BottomSheet";
import CalendarDrawer from "./CalendarDrawer";
import CommandPalette from "./CommandPalette";
import SaveButton from "./SaveButton";
import VenueCard from "./VenueCard";
import { useSavedList } from "@/lib/saved";
import { VENUES } from "@/lib/venues";

// Map is client-only (uses window / canvas)
const MapView = dynamic(() => import("./MapView"), {
  ssr: false,
  loading: () => (
    <div className="grid h-full place-items-center bg-canvas">
      <span className="eyebrow animate-pulse text-clay">Loading map…</span>
    </div>
  ),
});

type Filter = "All" | EventCategory;
type When = "all" | "today" | "weekend" | "week";
type LatLng = { lat: number; lng: number };

/** Great-circle distance in km (haversine). */
function distKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) *
      Math.cos((b.lat * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

// Returns [startMs, endMs] for a time window, or null for "all".
function timeWindow(when: When): [number, number] | null {
  if (when === "all") return null;
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (when === "today") {
    return [now.getTime(), start.getTime() + 24 * 3600e3];
  }
  if (when === "week") {
    return [now.getTime(), start.getTime() + 8 * 24 * 3600e3];
  }
  // weekend: upcoming Fri 17:00 → Sun 23:59 (or current weekend if within it)
  const day = start.getDay(); // 0 Sun .. 6 Sat
  const toFri = (5 - day + 7) % 7;
  const fri = new Date(start.getTime() + toFri * 24 * 3600e3);
  fri.setHours(17, 0, 0, 0);
  const sunEnd = new Date(fri.getTime());
  sunEnd.setDate(fri.getDate() + 2);
  sunEnd.setHours(23, 59, 59, 0);
  const startMs = day === 6 || day === 0 ? now.getTime() : fri.getTime();
  return [Math.min(startMs, fri.getTime()), sunEnd.getTime()];
}

export default function Experience({
  events,
  news,
  live,
}: {
  events: KenyaEvent[];
  news: NewsItem[];
  live: boolean;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedVenueId, setSelectedVenueId] = useState<string | null>(null);
  const [showVenues, setShowVenues] = useState(true);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("All");
  const [when, setWhen] = useState<When>("all");
  const [query, setQuery] = useState("");
  const [userPos, setUserPos] = useState<LatLng | null>(null);
  const [nearMe, setNearMe] = useState(false);
  const [locating, setLocating] = useState(false);

  const toggleNearMe = () => {
    if (nearMe) return setNearMe(false);
    if (userPos) return setNearMe(true);
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserPos({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setNearMe(true);
        setLocating(false);
      },
      () => setLocating(false),
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 }
    );
  };
  const [sheetSnap, setSheetSnap] = useState(1); // mobile sheet: 0 peek · 1 half · 2 full
  const [calOpen, setCalOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [tourIdx, setTourIdx] = useState<number | null>(null);
  const savedCount = useSavedList().length;

  // Deep links: /?calendar, /?search, /?event=<id> (shared event link).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.has("calendar")) setCalOpen(true);
    if (params.has("search")) setCmdOpen(true);
    const ev = params.get("event");
    if (ev) setSelectedId(ev);
  }, []);

  // ⌘K / Ctrl+K opens the command palette.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const categories = useMemo(() => {
    const present = new Set(events.map((e) => e.category));
    return (Object.keys(CATEGORY_META) as EventCategory[]).filter((c) =>
      present.has(c)
    );
  }, [events]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const win = timeWindow(when);
    const list = events.filter((e) => {
      if (filter !== "All" && e.category !== filter) return false;
      if (win) {
        const t = new Date(e.date).getTime();
        if (!(t >= win[0] && t <= win[1])) return false;
      }
      if (!q) return true;
      return `${e.title} ${e.artist ?? ""} ${e.venue} ${e.city} ${e.category}`
        .toLowerCase()
        .includes(q);
    });
    if (nearMe && userPos) {
      return [...list].sort((a, b) => distKm(userPos, a) - distKm(userPos, b));
    }
    return list;
  }, [events, filter, query, when, nearMe, userPos]);

  const selected = events.find((e) => e.id === selectedId) ?? null;

  const stats = useMemo(() => {
    const cities = new Set(events.map((e) => e.city)).size;
    const venues = new Set(events.map((e) => e.venue)).size;
    return { events: events.length, cities, venues };
  }, [events]);

  const select = (id: string | null) => {
    setSelectedId(id);
    if (id) setSelectedVenueId(null);
  };
  const selectVenue = (id: string) => {
    setSelectedVenueId(id);
    setSelectedId(null);
  };
  const selectedVenue = VENUES.find((v) => v.id === selectedVenueId) ?? null;

  // Spotlight: a cinematic auto fly-through of the soonest events.
  const tour = useMemo(() => filtered.slice(0, 12), [filtered]);
  const startTour = () => {
    if (!tour.length) return;
    setTourIdx(0);
  };
  const stopTour = () => setTourIdx(null);
  useEffect(() => {
    if (tourIdx === null) return;
    const e = tour[tourIdx];
    if (!e) {
      setTourIdx(null);
      return;
    }
    setSelectedId(e.id);
    const t = setTimeout(() => {
      setTourIdx((i) => {
        if (i === null) return null;
        return i + 1 < tour.length ? i + 1 : null;
      });
    }, 4600);
    return () => clearTimeout(t);
  }, [tourIdx, tour]);

  const list = (
    <EventList
      events={filtered}
      selectedId={selectedId}
      hoveredId={hoveredId}
      onSelect={select}
      onHover={setHoveredId}
      userPos={nearMe ? userPos : null}
    />
  );
  const search = (
    <SearchBox query={query} setQuery={setQuery} onCommand={() => setCmdOpen(true)} />
  );
  const timeRow = (
    <div className="flex items-center gap-2">
      <div className="min-w-0 flex-1">
        <TimeFilter when={when} setWhen={setWhen} />
      </div>
      <button
        onClick={toggleNearMe}
        title="Sort by distance from you"
        aria-pressed={nearMe}
        className={`eyebrow flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-[0.7rem] transition ${
          nearMe
            ? "border-transparent bg-signal text-paper"
            : "border-line bg-canvas text-muted hover:text-ink"
        }`}
      >
        <svg viewBox="0 0 24 24" className={`h-3.5 w-3.5 ${locating ? "animate-pulse" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="3" />
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
        </svg>
        {locating ? "Locating…" : "Near me"}
      </button>
    </div>
  );

  return (
    <div className="relative flex h-[100dvh] flex-col overflow-hidden bg-canvas text-ink">
      {/* ---- Top bar ---- */}
      <header className="z-30 flex shrink-0 items-center justify-between border-b border-line bg-paper/85 px-4 py-2.5 backdrop-blur sm:px-5 sm:py-3">
        <div className="flex items-baseline gap-2">
          <span className="font-serif text-xl font-semibold tracking-tight sm:text-2xl">
            Sherehe
          </span>
          <span className="eyebrow rounded bg-signal px-1.5 py-0.5 text-[0.55rem] text-paper">
            KE
          </span>
        </div>
        <nav className="hidden items-center gap-8 lg:flex">
          <a href="#" className="eyebrow text-muted transition hover:text-ink">Map</a>
          <a href="/nightlife" className="eyebrow text-muted transition hover:text-ink">
            Nightlife
          </a>
          <button
            onClick={() => setCalOpen(true)}
            className="eyebrow text-muted transition hover:text-ink"
          >
            Calendar
          </button>
        </nav>
        <div className="flex items-center gap-2 sm:gap-3">
          <a
            href="/nightlife"
            aria-label="Nightlife — reserve a table"
            className="flex items-center gap-1.5 rounded-full border border-signal/50 bg-signal/10 px-2.5 py-1.5 text-signal transition hover:bg-signal/20"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 4h14l-7 8z" /><path d="M12 12v7" /><path d="M8 21h8" />
            </svg>
            <span className="eyebrow hidden sm:inline">Nightlife</span>
          </a>
          <button
            onClick={tourIdx === null ? startTour : stopTour}
            aria-label="Spotlight tour"
            className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 transition ${
              tourIdx === null
                ? "border-line text-ink hover:bg-canvas"
                : "border-transparent bg-signal text-paper"
            }`}
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
              {tourIdx === null ? (
                <path d="M8 5v14l11-7z" />
              ) : (
                <rect x="6" y="6" width="12" height="12" rx="1.5" />
              )}
            </svg>
            <span className="eyebrow hidden sm:inline">
              {tourIdx === null ? "Spotlight" : `Stop ${tourIdx + 1}/${tour.length}`}
            </span>
          </button>
          <button
            onClick={() => setCalOpen(true)}
            aria-label="Open your calendar"
            className="relative flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1.5 text-ink transition hover:bg-canvas"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4.5" width="18" height="16" rx="2" />
              <path d="M3 9h18M8 2.5v4M16 2.5v4" />
            </svg>
            <span className="eyebrow hidden sm:inline">Calendar</span>
            {savedCount > 0 && (
              <span className="grid h-4 min-w-[1rem] place-items-center rounded-full bg-signal px-1 text-[0.55rem] font-semibold text-paper">
                {savedCount}
              </span>
            )}
          </button>
          <div className="hidden items-center gap-2 eyebrow text-clay sm:flex">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                live ? "bg-signal animate-pulse" : "bg-clay"
              }`}
            />
            <span className="hidden md:inline">
              {live ? "Live + curated" : "Curated feed"}
            </span>
          </div>
        </div>
      </header>

      {/* ---- Main ---- */}
      <main className="relative min-h-0 flex-1 lg:grid lg:grid-cols-[1fr_minmax(380px,460px)]">
        {/* Map — full-bleed on mobile, first column on desktop */}
        <section className="absolute inset-0 overflow-hidden lg:relative lg:inset-auto">
          <MapView
            events={filtered}
            venues={VENUES}
            showVenues={showVenues}
            selectedId={selectedId}
            hoveredId={hoveredId}
            onSelect={select}
            onHover={setHoveredId}
            onVenueSelect={selectVenue}
          />

          {/* Category filter chips — scroll on mobile, wrap on desktop */}
          <div className="no-scrollbar pointer-events-auto absolute inset-x-0 top-3 z-20 flex gap-1.5 overflow-x-auto px-3 lg:inset-x-auto lg:left-4 lg:max-w-[60%] lg:flex-wrap lg:px-0">
            <Chip active={filter === "All"} onClick={() => setFilter("All")}>
              All
            </Chip>
            {categories.map((c) => (
              <Chip
                key={c}
                active={filter === c}
                accent={CATEGORY_META[c].accent}
                onClick={() => setFilter(filter === c ? "All" : c)}
              >
                {CATEGORY_META[c].label}
              </Chip>
            ))}
            <button
              onClick={() => setShowVenues((v) => !v)}
              title="Show clubs with table booking"
              className={`eyebrow inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 backdrop-blur transition ${
                showVenues
                  ? "border-transparent bg-signal text-ink"
                  : "border-line bg-paper/85 text-muted hover:text-ink"
              }`}
            >
              <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 4h14l-7 8z" /><path d="M12 12v7" /><path d="M8 21h8" />
              </svg>
              Clubs
            </button>
          </div>
        </section>

        {/* Desktop right rail */}
        <aside className="hidden min-h-0 flex-col border-line bg-paper lg:flex lg:border-l">
          <div className="px-6 pb-4 pt-6">
            <p className="eyebrow text-signal">Now tracking · Kenya</p>
            <h1 className="mt-2 font-serif text-[2.1rem] leading-[1.05] tracking-tight">
              What&rsquo;s on across Kenya
            </h1>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
              Every concert, festival and night out worth leaving the house for —
              mapped, with verified tickets and live prices.
            </p>
            <div className="mt-4">{search}</div>
            <div className="mt-2.5">{timeRow}</div>
          </div>
          <div className="fine-scroll min-h-0 flex-1 overflow-y-auto px-3">{list}</div>
          <div className="grid grid-cols-3 gap-2 border-t border-line px-6 py-4">
            <Stat value={stats.events} label="Events" />
            <Stat value={stats.cities} label="Cities" />
            <Stat value={stats.venues} label="Venues" />
          </div>
        </aside>
      </main>

      {/* Mobile bottom sheet */}
      <BottomSheet
        snapIndex={sheetSnap}
        onSnapIndexChange={setSheetSnap}
        hidden={!!selected || !!selectedVenue}
      >
        <div className="shrink-0 px-4 pb-3">
          <div className="flex items-baseline justify-between">
            <p className="eyebrow text-signal">Now tracking · Kenya</p>
            <p className="eyebrow text-clay">
              {stats.events} events · {stats.cities} cities
            </p>
          </div>
          <div className="mt-2">{search}</div>
          <div className="mt-2">{timeRow}</div>
        </div>
        <div className="fine-scroll min-h-0 flex-1 overflow-y-auto px-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {list}
        </div>
      </BottomSheet>

      {/* Detail — slide-up sheet on mobile, floating card on desktop */}
      {selected && (
        <div className="pointer-events-none fixed inset-x-3 bottom-3 z-50 flex justify-center lg:absolute lg:inset-auto lg:bottom-4 lg:left-4 lg:block">
          <EventDetailCard event={selected} onClose={() => select(null)} />
        </div>
      )}

      {/* Venue (club) table-booking card */}
      {selectedVenue && (
        <div className="pointer-events-none fixed inset-x-3 bottom-3 z-50 flex justify-center lg:absolute lg:inset-auto lg:bottom-4 lg:left-4 lg:block">
          <VenueCard venue={selectedVenue} onClose={() => setSelectedVenueId(null)} />
        </div>
      )}

      {/* Live news ticker — desktop only to keep mobile clean */}
      <div className="hidden lg:block">
        <NewsTicker news={news} />
      </div>

      {/* Saved-events calendar */}
      <CalendarDrawer open={calOpen} onClose={() => setCalOpen(false)} />

      {/* ⌘K command palette */}
      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        events={events}
        onSelect={select}
      />
    </div>
  );
}

function SearchBox({
  query,
  setQuery,
  onCommand,
}: {
  query: string;
  setQuery: (v: string) => void;
  onCommand?: () => void;
}) {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-line bg-canvas px-3 py-2.5">
      <span className="text-clay">⌕</span>
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search artists, venues, cities…"
        className="w-full bg-transparent text-sm text-ink placeholder:text-clay focus:outline-none"
      />
      {query ? (
        <button
          onClick={() => setQuery("")}
          className="text-clay hover:text-ink"
          aria-label="Clear"
        >
          ✕
        </button>
      ) : (
        onCommand && (
          <button
            onClick={onCommand}
            aria-label="Open quick search"
            className="hidden rounded border border-line px-1.5 py-0.5 text-[0.6rem] text-clay transition hover:text-ink sm:block"
          >
            ⌘K
          </button>
        )
      )}
    </div>
  );
}

function TimeFilter({
  when,
  setWhen,
}: {
  when: When;
  setWhen: (w: When) => void;
}) {
  const opts: { key: When; label: string }[] = [
    { key: "all", label: "All" },
    { key: "today", label: "Tonight" },
    { key: "weekend", label: "Weekend" },
    { key: "week", label: "This week" },
  ];
  return (
    <div className="no-scrollbar flex gap-1 overflow-x-auto rounded-xl border border-line bg-canvas p-1">
      {opts.map((o) => (
        <button
          key={o.key}
          onClick={() => setWhen(o.key)}
          className={`eyebrow flex-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 transition ${
            when === o.key ? "bg-ink text-paper" : "text-muted hover:text-ink"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function EventList({
  events,
  selectedId,
  hoveredId,
  onSelect,
  onHover,
  userPos,
}: {
  events: KenyaEvent[];
  selectedId: string | null;
  hoveredId: string | null;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
  userPos?: LatLng | null;
}) {
  if (events.length === 0) {
    return (
      <p className="px-3 py-10 text-center text-sm text-muted">
        No events match. Try a different filter.
      </p>
    );
  }
  return (
    <ul className="space-y-1 pb-4">
      {events.map((e) => (
        <EventRow
          key={e.id}
          event={e}
          active={e.id === selectedId}
          hovered={e.id === hoveredId}
          onClick={() => onSelect(e.id)}
          onHover={onHover}
          km={userPos ? distKm(userPos, e) : null}
        />
      ))}
    </ul>
  );
}

function Chip({
  children,
  active,
  accent,
  onClick,
}: {
  children: React.ReactNode;
  active: boolean;
  accent?: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`eyebrow inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 backdrop-blur transition ${
        active
          ? "border-transparent bg-ink text-paper"
          : "border-line bg-paper/85 text-muted hover:text-ink"
      }`}
    >
      {accent && (
        <span className="h-1.5 w-1.5 rounded-full" style={{ background: accent }} />
      )}
      {children}
    </button>
  );
}

function EventRow({
  event,
  active,
  hovered,
  onClick,
  onHover,
  km = null,
}: {
  event: KenyaEvent;
  active: boolean;
  hovered: boolean;
  onClick: () => void;
  onHover: (id: string | null) => void;
  km?: number | null;
}) {
  const { day, month } = formatDate(event.date);
  const accent = CATEGORY_META[event.category].accent;
  return (
    <li>
      <div
        role="button"
        tabIndex={0}
        onClick={onClick}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onClick();
          }
        }}
        onMouseEnter={() => onHover(event.id)}
        onMouseLeave={() => onHover(null)}
        className={`group flex w-full cursor-pointer items-center gap-3 rounded-xl p-2 pr-3 text-left transition ${
          active ? "bg-canvas" : hovered ? "bg-canvas/70" : "active:bg-canvas/70 lg:hover:bg-canvas/60"
        }`}
      >
        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-canvas">
          {event.image && (
            <span
              className="absolute inset-0 bg-cover bg-center grayscale transition duration-500 group-hover:scale-105 group-hover:grayscale-0"
              style={{ backgroundImage: `url(${thumb(event.image, 120, 120)})` }}
            />
          )}
          <span className="absolute left-1 top-1 rounded bg-paper/85 px-1 py-0.5 text-center font-serif text-[0.7rem] leading-none text-ink backdrop-blur">
            {day}
            <span className="block text-[0.42rem] tracking-widest text-clay">
              {month}
            </span>
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span
              className="h-1.5 w-1.5 shrink-0 rounded-full"
              style={{ background: accent }}
            />
            <p className="truncate font-medium leading-snug text-ink">
              {event.title}
            </p>
          </div>
          <p className="mt-0.5 truncate text-xs text-muted">
            {event.venue} · {event.city}
          </p>
          <p className="mt-1 flex items-center gap-2 text-xs font-medium text-ink">
            <span>
              {formatPrice(event.priceFrom, event.priceTo, event.currency).replace(
                "KES ",
                "KSh "
              )}
            </span>
            <span className="font-normal text-clay">
              {relativeFromNow(event.date)}
              {km !== null && (
                <span className="ml-1.5 text-signal">
                  · {km < 10 ? km.toFixed(1) : Math.round(km)} km
                </span>
              )}
            </span>
            {tableOffer(event) && (
              <span className="eyebrow ml-auto inline-flex items-center gap-1 rounded-full border border-signal/40 bg-signal/10 px-1.5 py-0.5 text-[0.5rem] text-signal">
                <svg viewBox="0 0 24 24" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 11h16M6 11V7h12v4M7 11v8M17 11v8" />
                </svg>
                Tables
              </span>
            )}
          </p>
        </div>

        <SaveButton event={event} />
      </div>
    </li>
  );
}

function useCountUp(target: number, ms = 950) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min((t - start) / ms, 1);
      setN(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return n;
}

function Stat({ value, label }: { value: number; label: string }) {
  const shown = useCountUp(value);
  return (
    <div>
      <p className="font-serif text-3xl leading-none tracking-tight tabular-nums">
        {shown.toString().padStart(2, "0")}
      </p>
      <p className="eyebrow mt-1 text-clay">{label}</p>
    </div>
  );
}
