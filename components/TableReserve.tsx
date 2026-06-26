"use client";

import { useState } from "react";
import type { TableOffer, TableTier } from "@/lib/tables";
import { cheapestTable } from "@/lib/tables";

// Sherehe concierge line that brokers the booking (placeholder for launch).
const CONCIERGE = "254700000000";
const ksh = (n: number) => `KSh ${n.toLocaleString("en-KE")}`;

type Status = "idle" | "sending" | "pending" | "done";

export default function TableReserve({
  title,
  whenLabel,
  offer,
  tone = "light",
}: {
  title: string;
  whenLabel: string;
  offer: TableOffer;
  tone?: "light" | "dark";
}) {
  const [open, setOpen] = useState(false);
  const [tierId, setTierId] = useState<string>(offer.tiers[0].id);
  const [party, setParty] = useState(4);
  const [phone, setPhone] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [ref, setRef] = useState("");

  const tier = offer.tiers.find((t) => t.id === tierId) as TableTier;
  const perHead = Math.ceil(tier.from / party);
  const validPhone = /^(?:\+?254|0)7\d{8}$/.test(phone.replace(/\s/g, ""));

  const reserve = () => {
    if (!validPhone || status === "sending" || status === "pending") return;
    setStatus("sending");
    setTimeout(() => setStatus("pending"), 900);
    setTimeout(() => {
      setRef("SHRE-" + Math.random().toString(36).slice(2, 6).toUpperCase());
      setStatus("done");
    }, 3000);
  };

  const waLink = () => {
    const msg = `Hi Sherehe 👋 I'd like to reserve a ${tier.name} (${tier.capacity}) for ${party} at ${offer.venue} — ${title}, ${whenLabel}.`;
    return `https://wa.me/${CONCIERGE}?text=${encodeURIComponent(msg)}`;
  };

  return (
    <>
      {/* CTA */}
      <button
        onClick={() => setOpen(true)}
        className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition ${
          tone === "dark"
            ? "border-signal/50 bg-signal/15 hover:bg-signal/25"
            : "border-signal/40 bg-signal/10 hover:bg-signal/15"
        }`}
      >
        <span className="flex items-center gap-2">
          <svg viewBox="0 0 24 24" className="h-4 w-4 text-signal" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 11h16M6 11V7a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v4M7 11v8M17 11v8M5 19h14" />
          </svg>
          <span className={`text-sm font-medium ${tone === "dark" ? "text-paper" : "text-ink"}`}>
            Reserve a table · bottle service
          </span>
        </span>
        <span className="eyebrow text-signal">from {ksh(cheapestTable(offer))}</span>
      </button>

      {!open ? null : (
        <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center">
          <div onClick={() => setOpen(false)} className="absolute inset-0 bg-ink/40 backdrop-blur-sm" />
          <div className="relative max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-paper shadow-card sm:max-w-[440px] sm:rounded-2xl">
            {/* Header */}
            <div className="flex items-start justify-between border-b border-line px-5 pb-4 pt-5">
              <div>
                <p className="eyebrow text-signal">Tables · {offer.venue}</p>
                <h3 className="mt-1 font-serif text-xl leading-tight">{title}</h3>
                <p className="mt-1 text-xs text-clay">
                  Indicative pricing — confirmed & held by the venue on request.
                </p>
              </div>
              <button onClick={() => setOpen(false)} aria-label="Close" className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line text-ink transition hover:bg-canvas">
                ✕
              </button>
            </div>

            {status === "done" ? (
              <Confirmation venue={offer.venue} reference={ref} onClose={() => setOpen(false)} />
            ) : (
              <div className="space-y-4 p-5">
                {/* Tiers */}
                <div className="space-y-2">
                  {offer.tiers.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setTierId(t.id)}
                      className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition ${
                        t.id === tierId ? "border-signal bg-signal/5" : "border-line hover:bg-canvas"
                      }`}
                    >
                      <span className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border ${t.id === tierId ? "border-signal" : "border-line"}`}>
                        {t.id === tierId && <span className="h-2 w-2 rounded-full bg-signal" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="text-sm font-medium text-ink">{t.name}</span>
                          <span className="text-sm font-semibold text-ink">{ksh(t.from)}</span>
                        </span>
                        <span className="block text-xs text-muted">{t.capacity} · {t.perk}</span>
                      </span>
                    </button>
                  ))}
                </div>

                {/* Party size */}
                <div className="flex items-center justify-between rounded-xl border border-line px-4 py-2.5">
                  <span className="text-sm text-ink">Splitting between</span>
                  <div className="flex items-center gap-3">
                    <Stepper onClick={() => setParty((p) => Math.max(2, p - 1))}>−</Stepper>
                    <span className="w-10 text-center text-sm font-semibold tabular-nums">{party}</span>
                    <Stepper onClick={() => setParty((p) => Math.min(14, p + 1))}>+</Stepper>
                  </div>
                </div>

                {/* Split summary */}
                <div className="rounded-xl bg-canvas px-4 py-3">
                  <div className="flex items-baseline justify-between">
                    <span className="text-sm text-muted">Your share via M-Pesa</span>
                    <span className="font-serif text-2xl text-ink">{ksh(perHead)}</span>
                  </div>
                  <p className="mt-1 text-xs text-clay">
                    {party} people · {ksh(tier.from)} table. Each guest gets their own M-Pesa request.
                  </p>
                </div>

                {/* Phone + actions */}
                <div className="space-y-2">
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    inputMode="tel"
                    placeholder="Your M-Pesa number · 07XX XXX XXX"
                    className="w-full rounded-xl border border-line bg-canvas px-4 py-3 text-sm text-ink placeholder:text-clay focus:border-signal focus:outline-none"
                  />
                  <button
                    onClick={reserve}
                    disabled={!validPhone || status !== "idle"}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-ink py-3.5 text-sm font-medium text-paper transition enabled:hover:bg-ink/90 disabled:opacity-50"
                  >
                    {status === "idle" && <>Reserve & send M-Pesa request</>}
                    {status === "sending" && <>Sending request…</>}
                    {status === "pending" && (
                      <>
                        <span className="h-2 w-2 animate-pulse rounded-full bg-signal" />
                        Approve the prompt on {phone || "your phone"}
                      </>
                    )}
                  </button>
                  <a
                    href={waLink()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block rounded-xl border border-line py-2.5 text-center text-sm text-ink transition hover:bg-canvas"
                  >
                    Or reserve on WhatsApp
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

function Stepper({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button onClick={onClick} className="grid h-8 w-8 place-items-center rounded-full border border-line text-ink transition hover:bg-canvas">
      {children}
    </button>
  );
}

function Confirmation({
  venue,
  reference,
  onClose,
}: {
  venue: string;
  reference: string;
  onClose: () => void;
}) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      <div className="grid h-14 w-14 place-items-center rounded-full bg-signal/15 text-signal">
        <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 6 9 17l-5-5" />
        </svg>
      </div>
      <p className="mt-4 font-serif text-xl">Table held at {venue}</p>
      <p className="mt-1.5 text-sm leading-relaxed text-muted">
        Payment received. {venue} will confirm your table shortly — show this
        reference at the door.
      </p>
      <p className="mt-4 rounded-lg border border-dashed border-line px-4 py-2 font-mono text-sm tracking-widest text-ink">
        {reference}
      </p>
      <button onClick={onClose} className="mt-6 rounded-xl bg-ink px-6 py-2.5 text-sm font-medium text-paper transition hover:bg-ink/90">
        Done
      </button>
    </div>
  );
}
