"use client";

import { useEffect, useMemo, useState } from "react";
import type { KenyaEvent } from "@/lib/types";
import { useSavedList, removeSaved } from "@/lib/saved";
import { downloadICS, googleCalUrl } from "@/lib/calendar";
import { formatDate } from "@/lib/format";

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];
const pad = (n: number) => String(n).padStart(2, "0");
const dayKey = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// Smaller image variant for the little calendar tiles where supported.
const thumb = (url: string) =>
  url.includes("images.unsplash.com") ? url.replace("w=1200", "w=200") : url;

export default function CalendarDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const saved = useSavedList();
  const [cursor, setCursor] = useState(() => {
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), 1);
  });
  const [selDay, setSelDay] = useState<string | null>(null);

  // On open, jump the grid to the month of the soonest (upcoming) saved event
  // so the poster tiles are visible without hunting through months.
  useEffect(() => {
    if (!open || !saved.length) return;
    const now = Date.now();
    const target =
      saved.find((e) => new Date(e.date).getTime() >= now - 12 * 3600 * 1000) ??
      saved[0];
    const d = new Date(target.date);
    setCursor(new Date(d.getFullYear(), d.getMonth(), 1));
    setSelDay(null);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const byDay = useMemo(() => {
    const m = new Map<string, KenyaEvent[]>();
    for (const e of saved) {
      const k = dayKey(new Date(e.date));
      (m.get(k) ?? m.set(k, []).get(k)!).push(e);
    }
    return m;
  }, [saved]);

  // Month grid cells (Monday-first), padded with leading blanks.
  const cells = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const first = new Date(year, month, 1);
    const lead = (first.getDay() + 6) % 7; // Mon=0
    const total = new Date(year, month + 1, 0).getDate();
    const out: (Date | null)[] = [];
    for (let i = 0; i < lead; i++) out.push(null);
    for (let d = 1; d <= total; d++) out.push(new Date(year, month, d));
    return out;
  }, [cursor]);

  const agenda = useMemo(
    () => (selDay ? saved.filter((e) => dayKey(new Date(e.date)) === selDay) : saved),
    [saved, selDay]
  );

  const monthLabel = cursor.toLocaleDateString("en-KE", {
    month: "long",
    year: "numeric",
  });
  const todayKey = dayKey(new Date());
  const shift = (n: number) =>
    setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + n, 1));

  return (
    <div
      className={`fixed inset-0 z-[60] transition ${
        open ? "pointer-events-auto" : "pointer-events-none"
      }`}
      aria-hidden={!open}
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-ink/30 backdrop-blur-sm transition-opacity duration-300 ${
          open ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Panel */}
      <aside
        className={`absolute inset-y-0 right-0 flex w-full max-w-[440px] flex-col bg-paper shadow-card transition-transform duration-[450ms] ease-[cubic-bezier(.22,1,.36,1)] ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-line px-6 pb-4 pt-6">
          <div>
            <p className="eyebrow text-signal">Your calendar</p>
            <h2 className="mt-1 font-serif text-[1.7rem] leading-none tracking-tight">
              Saved events
            </h2>
            <p className="mt-1.5 text-xs text-muted">
              {saved.length
                ? `${saved.length} event${saved.length > 1 ? "s" : ""} you'll be reminded about`
                : "Nothing saved yet"}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="grid h-8 w-8 place-items-center rounded-full border border-line text-ink transition hover:bg-canvas"
          >
            ✕
          </button>
        </div>

        {saved.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="fine-scroll min-h-0 flex-1 overflow-y-auto">
            {/* Month grid */}
            <div className="px-6 pb-5 pt-5">
              <div className="mb-3 flex items-center justify-between">
                <span className="font-serif text-lg">{monthLabel}</span>
                <div className="flex gap-1">
                  <GridBtn onClick={() => shift(-1)} label="Previous month">
                    ‹
                  </GridBtn>
                  <GridBtn onClick={() => shift(1)} label="Next month">
                    ›
                  </GridBtn>
                </div>
              </div>
              <div className="grid grid-cols-7 gap-y-1 text-center">
                {WEEKDAYS.map((w, i) => (
                  <span key={i} className="eyebrow pb-1 text-[0.55rem] text-clay">
                    {w}
                  </span>
                ))}
                {cells.map((d, i) => {
                  if (!d) return <span key={i} />;
                  const k = dayKey(d);
                  const evs = byDay.get(k);
                  const has = !!evs?.length;
                  const poster = evs?.find((e) => e.image)?.image;
                  const isToday = k === todayKey;
                  const isSel = k === selDay;
                  return (
                    <button
                      key={i}
                      disabled={!has}
                      onClick={() => setSelDay(isSel ? null : k)}
                      style={
                        poster
                          ? {
                              backgroundImage: `url(${thumb(poster)})`,
                              backgroundSize: "cover",
                              backgroundPosition: "center",
                            }
                          : undefined
                      }
                      className={`relative mx-auto grid h-12 w-12 place-items-center overflow-hidden rounded-xl text-sm transition ${
                        has
                          ? "text-paper hover:brightness-105"
                          : "text-clay/60"
                      } ${
                        isSel
                          ? "ring-2 ring-signal"
                          : isToday
                          ? "ring-1 ring-signal"
                          : has
                          ? "ring-1 ring-line"
                          : ""
                      }`}
                    >
                      {has ? (
                        <>
                          {!poster && <span className="absolute inset-0 bg-ink" />}
                          <span className="absolute inset-0 bg-gradient-to-t from-ink/75 via-ink/15 to-ink/10" />
                          <span className="absolute left-1.5 top-1 text-[0.72rem] font-semibold leading-none text-paper drop-shadow">
                            {d.getDate()}
                          </span>
                          {evs.length > 1 && (
                            <span className="absolute bottom-1 right-1 grid h-3.5 min-w-[0.875rem] place-items-center rounded-full bg-signal px-1 text-[0.5rem] font-bold leading-none text-paper">
                              {evs.length}
                            </span>
                          )}
                        </>
                      ) : (
                        <span>{d.getDate()}</span>
                      )}
                    </button>
                  );
                })}
              </div>
              {selDay && (
                <button
                  onClick={() => setSelDay(null)}
                  className="eyebrow mt-3 text-signal hover:underline"
                >
                  ← Show all saved
                </button>
              )}
            </div>

            {/* Agenda */}
            <div className="border-t border-line px-4 py-3">
              <Agenda events={agenda} />
            </div>
          </div>
        )}

        {/* Footer sync actions */}
        {saved.length > 0 && (
          <div className="border-t border-line px-6 py-4">
            <button
              onClick={() => downloadICS(saved)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-ink py-3 text-sm font-medium text-paper transition hover:bg-ink/90"
            >
              Sync to calendar — download .ics
            </button>
            <p className="mt-2 text-center text-[0.7rem] leading-relaxed text-clay">
              Import the file into Google, Apple or Outlook — or tap “Google” on
              any event to add it directly.
            </p>
          </div>
        )}
      </aside>
    </div>
  );
}

function GridBtn({
  children,
  onClick,
  label,
}: {
  children: React.ReactNode;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className="grid h-7 w-7 place-items-center rounded-full border border-line text-ink transition hover:bg-canvas"
    >
      {children}
    </button>
  );
}

function Agenda({ events }: { events: KenyaEvent[] }) {
  if (events.length === 0) {
    return <p className="px-2 py-6 text-center text-sm text-muted">No events this day.</p>;
  }
  // Group by date with a serif date header.
  const groups: { key: string; label: string; items: KenyaEvent[] }[] = [];
  for (const e of events) {
    const d = new Date(e.date);
    const key = dayKey(d);
    const label = d.toLocaleDateString("en-KE", {
      weekday: "short",
      day: "numeric",
      month: "long",
    });
    const g = groups.find((x) => x.key === key);
    if (g) g.items.push(e);
    else groups.push({ key, label, items: [e] });
  }

  return (
    <div className="space-y-4">
      {groups.map((g) => (
        <div key={g.key}>
          <p className="eyebrow px-2 pb-1 text-clay">{g.label}</p>
          <ul className="space-y-1">
            {g.items.map((e) => (
              <AgendaRow key={e.id} event={e} />
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function AgendaRow({ event }: { event: KenyaEvent }) {
  const { time } = formatDate(event.date);
  return (
    <li className="group flex items-center gap-3 rounded-xl px-2 py-2 transition hover:bg-canvas">
      <div className="w-12 shrink-0 text-right">
        <span className="text-xs font-medium text-ink">{time || "—"}</span>
      </div>
      <div className="h-9 w-px bg-line" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-ink">{event.title}</p>
        <p className="truncate text-xs text-muted">
          {event.venue} · {event.city}
        </p>
      </div>
      <a
        href={googleCalUrl(event)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => e.stopPropagation()}
        className="eyebrow shrink-0 rounded-full border border-line px-2.5 py-1 text-[0.55rem] text-ink transition hover:border-signal hover:text-signal"
      >
        Google
      </a>
      <button
        onClick={() => removeSaved(event.id)}
        aria-label="Remove"
        className="shrink-0 text-clay transition hover:text-ink"
      >
        ✕
      </button>
    </li>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-10 text-center">
      <div className="grid h-14 w-14 place-items-center rounded-full border border-line text-clay">
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.6">
          <rect x="3" y="4.5" width="18" height="16" rx="2" />
          <path d="M3 9h18M8 2.5v4M16 2.5v4" />
        </svg>
      </div>
      <p className="mt-4 font-serif text-xl">Your calendar is empty</p>
      <p className="mt-1.5 text-sm leading-relaxed text-muted">
        Tap the bookmark on any event to save it here. You can then add it to
        Google Calendar or export everything at once.
      </p>
    </div>
  );
}
