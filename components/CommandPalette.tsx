"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { KenyaEvent } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { thumb } from "@/lib/img";

// A premium ⌘K palette to fuzzily jump to any event, city or category.
export default function CommandPalette({
  open,
  onClose,
  events,
  onSelect,
}: {
  open: boolean;
  onClose: () => void;
  events: KenyaEvent[];
  onSelect: (id: string) => void;
}) {
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const results = useMemo(() => {
    const query = q.trim().toLowerCase();
    const base = events;
    const matched = query
      ? base.filter((e) =>
          `${e.title} ${e.artist ?? ""} ${e.venue} ${e.city} ${e.category}`
            .toLowerCase()
            .includes(query)
        )
      : base;
    return matched.slice(0, 24);
  }, [q, events]);

  useEffect(() => {
    if (open) {
      setQ("");
      setActive(0);
      // focus after the open transition
      const t = setTimeout(() => inputRef.current?.focus(), 60);
      return () => clearTimeout(t);
    }
  }, [open]);

  useEffect(() => setActive(0), [q]);

  // keep the active row in view
  useEffect(() => {
    const el = listRef.current?.children[active] as HTMLElement | undefined;
    el?.scrollIntoView({ block: "nearest" });
  }, [active]);

  if (!open) return null;

  const choose = (e?: KenyaEvent) => {
    if (!e) return;
    onSelect(e.id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[70]">
      <div onClick={onClose} className="absolute inset-0 bg-ink/30 backdrop-blur-sm" />
      <div className="absolute left-1/2 top-[12vh] w-[92vw] max-w-[560px] -translate-x-1/2 overflow-hidden rounded-2xl border border-line bg-paper shadow-card animate-fade-up">
        {/* Input */}
        <div className="flex items-center gap-3 border-b border-line px-4 py-3.5">
          <span className="text-clay">⌕</span>
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((i) => Math.min(i + 1, results.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((i) => Math.max(i - 1, 0));
              } else if (e.key === "Enter") {
                e.preventDefault();
                choose(results[active]);
              } else if (e.key === "Escape") {
                onClose();
              }
            }}
            placeholder="Search events, artists, venues, cities…"
            className="w-full bg-transparent text-[0.95rem] text-ink placeholder:text-clay focus:outline-none"
          />
          <kbd className="hidden rounded border border-line px-1.5 py-0.5 text-[0.6rem] text-clay sm:block">
            ESC
          </kbd>
        </div>

        {/* Results */}
        <ul ref={listRef} className="fine-scroll max-h-[52vh] overflow-y-auto p-1.5">
          {results.length === 0 ? (
            <li className="px-3 py-8 text-center text-sm text-muted">
              No matches for “{q}”.
            </li>
          ) : (
            results.map((e, i) => {
              const { day, month } = formatDate(e.date);
              return (
                <li key={e.id}>
                  <button
                    onMouseEnter={() => setActive(i)}
                    onClick={() => choose(e)}
                    className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition ${
                      i === active ? "bg-canvas" : ""
                    }`}
                  >
                    <span
                      className="h-10 w-10 shrink-0 rounded-lg bg-canvas bg-cover bg-center grayscale"
                      style={
                        e.image
                          ? { backgroundImage: `url(${thumb(e.image, 80, 80)})` }
                          : undefined
                      }
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-ink">
                        {e.title}
                      </span>
                      <span className="block truncate text-xs text-muted">
                        {e.venue} · {e.city}
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block font-serif text-base leading-none text-ink">
                        {day}
                      </span>
                      <span className="eyebrow text-[0.5rem] text-clay">{month}</span>
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>

        <div className="flex items-center justify-between border-t border-line px-4 py-2 text-[0.65rem] text-clay">
          <span>↑↓ to navigate · ↵ to open</span>
          <span>{results.length} results</span>
        </div>
      </div>
    </div>
  );
}
