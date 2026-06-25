"use client";

import type { NewsItem } from "@/lib/types";

export default function NewsTicker({ news }: { news: NewsItem[] }) {
  if (!news.length) return null;
  // Duplicate the list so the marquee loops seamlessly.
  const loop = [...news, ...news];

  return (
    <div className="flex items-center gap-4 border-t border-line bg-paper/80 px-4 py-2 backdrop-blur">
      <span className="eyebrow flex shrink-0 items-center gap-2 text-signal">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-signal" />
        Live wire
      </span>
      <div className="group relative flex-1 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_4%,black_96%,transparent)]">
        <div className="flex w-max animate-[ticker_60s_linear_infinite] gap-10 group-hover:[animation-play-state:paused]">
          {loop.map((n, i) => (
            <a
              key={`${n.id}-${i}`}
              href={n.link}
              target="_blank"
              rel="noopener noreferrer"
              className="flex shrink-0 items-center gap-2 text-sm text-muted transition hover:text-ink"
            >
              <span className="font-medium text-ink">{n.title}</span>
              <span className="text-[0.65rem] uppercase tracking-wider text-clay">
                {n.source}
              </span>
            </a>
          ))}
        </div>
      </div>
      <style jsx>{`
        @keyframes ticker {
          from {
            transform: translateX(0);
          }
          to {
            transform: translateX(-50%);
          }
        }
      `}</style>
    </div>
  );
}
