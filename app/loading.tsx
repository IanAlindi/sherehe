// Instant skeleton shown while the server fetches live events — the app feels
// immediate even on a cold cache.
export default function Loading() {
  return (
    <div className="flex h-[100dvh] flex-col bg-canvas text-ink">
      {/* Header ghost */}
      <div className="flex items-center justify-between border-b border-line bg-paper px-4 py-3 sm:px-5">
        <div className="flex items-baseline gap-2">
          <span className="font-serif text-xl font-semibold tracking-tight sm:text-2xl">
            Sherehe
          </span>
          <span className="eyebrow rounded bg-signal px-1.5 py-0.5 text-[0.55rem] text-paper">
            KE
          </span>
        </div>
        <div className="h-7 w-40 animate-pulse rounded-full bg-canvas" />
      </div>

      <div className="flex min-h-0 flex-1">
        {/* Map ghost */}
        <div className="relative flex-1 overflow-hidden bg-[#f4f4f2]">
          <div className="absolute left-4 top-4 flex gap-2">
            {[64, 80, 72, 88].map((w, i) => (
              <span
                key={i}
                className="h-8 animate-pulse rounded-full bg-paper"
                style={{ width: w, animationDelay: `${i * 120}ms` }}
              />
            ))}
          </div>
          <div className="absolute inset-0 grid place-items-center">
            <div className="flex flex-col items-center gap-3">
              <span className="relative flex h-3 w-3">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-signal/60" />
                <span className="relative inline-flex h-3 w-3 rounded-full bg-signal" />
              </span>
              <span className="eyebrow text-clay">Finding tonight&rsquo;s events…</span>
            </div>
          </div>
        </div>

        {/* Rail ghost (desktop) */}
        <div className="hidden w-[420px] flex-col border-l border-line bg-paper px-6 pt-6 lg:flex">
          <div className="h-3 w-32 animate-pulse rounded bg-canvas" />
          <div className="mt-3 h-9 w-72 animate-pulse rounded bg-canvas" />
          <div className="mt-2 h-4 w-60 animate-pulse rounded bg-canvas" />
          <div className="mt-5 h-11 w-full animate-pulse rounded-xl bg-canvas" />
          <div className="mt-6 space-y-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <div
                  className="h-14 w-14 animate-pulse rounded-lg bg-canvas"
                  style={{ animationDelay: `${i * 90}ms` }}
                />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-3/4 animate-pulse rounded bg-canvas" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-canvas" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
