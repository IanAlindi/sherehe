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
    toggleSaved(event);
  };

  if (variant === "full") {
    return (
      <button
        onClick={onClick}
        aria-pressed={saved}
        className={`inline-flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition ${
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
      className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border transition ${
        saved
          ? "border-signal/40 bg-signal/10 text-signal"
          : "border-line bg-paper/80 text-clay hover:text-ink"
      }`}
    >
      <Bookmark filled={saved} />
    </button>
  );
}
