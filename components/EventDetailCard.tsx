"use client";

import { CATEGORY_META, type KenyaEvent } from "@/lib/types";
import { formatDate, formatPrice, relativeFromNow } from "@/lib/format";
import { googleCalUrl } from "@/lib/calendar";
import { thumb } from "@/lib/img";
import SaveButton from "./SaveButton";

export default function EventDetailCard({
  event,
  onClose,
}: {
  event: KenyaEvent;
  onClose: () => void;
}) {
  const accent = CATEGORY_META[event.category].accent;
  const { full, time } = formatDate(event.date);

  return (
    <div className="pointer-events-auto w-full max-w-[440px] animate-fade-up overflow-hidden rounded-2xl border border-line bg-paper shadow-card lg:w-[340px]">
      {/* Visual */}
      <div
        className="relative h-40 w-full bg-[#1f1f1f]"
        style={
          event.image
            ? { background: `center/cover no-repeat url(${thumb(event.image, 760, 380)})` }
            : undefined
        }
      >
        <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/10 to-transparent" />
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 grid h-7 w-7 place-items-center rounded-full bg-paper/90 text-ink transition hover:bg-paper"
        >
          ✕
        </button>
        <span className="eyebrow absolute left-4 top-3 inline-flex items-center gap-1.5 rounded-full bg-paper/90 px-2.5 py-1 text-[0.58rem] text-ink backdrop-blur">
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: accent }} />
          {CATEGORY_META[event.category].label}
        </span>
        <div className="absolute bottom-3 left-4 right-4">
          <p className="eyebrow text-paper/80">{relativeFromNow(event.date)}</p>
          <h3 className="font-serif text-xl leading-tight text-paper">
            {event.title}
          </h3>
        </div>
      </div>

      {/* Body */}
      <div className="space-y-3 p-4">
        <p className="text-sm leading-relaxed text-muted">{event.description}</p>

        <dl className="space-y-1.5 border-t border-line pt-3 text-sm">
          <div className="flex gap-2">
            <dt className="w-16 shrink-0 text-clay">When</dt>
            <dd className="text-ink">
              {full}
              {time ? ` · ${time}` : ""}
            </dd>
          </div>
          <div className="flex gap-2">
            <dt className="w-16 shrink-0 text-clay">Where</dt>
            <dd className="text-ink">
              {event.venue}, {event.city}
            </dd>
          </div>
          <div className="flex gap-2">
            <dt className="w-16 shrink-0 text-clay">Tickets</dt>
            <dd className="font-medium text-ink">
              {formatPrice(event.priceFrom, event.priceTo, event.currency)}
            </dd>
          </div>
        </dl>

        {event.ticketUrl ? (
          <a
            href={event.ticketUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center justify-between rounded-xl bg-ink px-4 py-3 text-paper transition hover:bg-signal"
          >
            <span className="flex items-center gap-2">
              {event.verified && (
                <span className="text-signal-soft group-hover:text-paper" title="Verified vendor">
                  ✓
                </span>
              )}
              <span className="text-sm font-medium">
                Get tickets · {event.ticketVendor ?? "Official"}
              </span>
            </span>
            <span className="transition group-hover:translate-x-1">→</span>
          </a>
        ) : (
          <p className="rounded-xl bg-canvas px-4 py-3 text-center text-sm text-muted">
            Ticket link coming soon
          </p>
        )}

        {/* Calendar actions */}
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <SaveButton event={event} variant="full" />
          <a
            href={googleCalUrl(event)}
            target="_blank"
            rel="noopener noreferrer"
            title="Add to Google Calendar"
            className="grid place-items-center rounded-xl border border-line px-3 text-sm text-ink transition hover:border-signal hover:text-signal"
          >
            <span className="eyebrow">Google</span>
          </a>
        </div>
      </div>
    </div>
  );
}
