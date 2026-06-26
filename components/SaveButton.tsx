"use client";

import type { KenyaEvent } from "@/lib/types";
import { toggleSaved, useIsSaved } from "@/lib/saved";

function Bookmark({ filled }: { filled: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
    >
      <path d="M6 3.5h12a1 1 0 0 1 1 1v16l-7-4-7 4v-16a1 1 0 0 1 1-1z" />
    </svg>
  );
}

export default function SaveButton({
  event,
  variant = "icon",
}: {
  event: KenyaEvent;
  variant?: "icon" | "full";
}) {
  const saved = useIsSaved(event.id);
  const onClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const becoming = !saved;
    toggleSaved(event);
    if (becoming) {
      if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(12);
      burst(e.currentTarget as HTMLElement);
    }
  };

  if (variant === "full") {
    return (
      <button
        onClick={onClick}
        aria-pressed={saved}
        className={`relative inline-flex w-full items-center justify-center gap-2 overflow-visible rounded-xl border px-4 py-2.5 text-sm font-medium transition ${
          saved
            ? "border-signal/40 bg-signal/10 text-signal"
            : "border-line text-ink hover:bg-canvas"
        }`}
      >
        <Bookmark filled={saved} />
        {saved ? "Saved to calendar" : "Save & remind me"}
      </button>
    );
  }

  return (
    <button
      onClick={onClick}
      aria-pressed={saved}
      aria-label={saved ? "Remove from calendar" : "Save to calendar"}
      title={saved ? "Saved" : "Save & remind me"}
      className={`relative grid h-8 w-8 shrink-0 place-items-center overflow-visible rounded-full border transition ${
        saved
          ? "border-signal/40 bg-signal/10 text-signal"
          : "border-line bg-paper/80 text-clay hover:text-ink"
      }`}
    >
      <Bookmark filled={saved} />
    </button>
  );
}

// A small gold/ink confetti burst when an event is saved.
function burst(host: HTMLElement) {
  const N = 14;
  for (let i = 0; i < N; i++) {
    const s = document.createElement("span");
    s.className = "sx-confetti";
    const ang = (Math.PI * 2 * i) / N + Math.random() * 0.6;
    const dist = 16 + Math.random() * 20;
    s.style.setProperty("--dx", `${Math.cos(ang) * dist}px`);
    s.style.setProperty("--dy", `${Math.sin(ang) * dist}px`);
    s.style.background = i % 2 ? "#b0894a" : "#141414";
    host.appendChild(s);
    setTimeout(() => s.remove(), 760);
  }
}
