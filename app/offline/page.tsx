import Link from "next/link";

export const metadata = { title: "Offline — Sherehe" };

export default function OfflinePage() {
  return (
    <div className="grid min-h-[100dvh] place-items-center bg-canvas px-6 text-center text-ink">
      <div>
        <p className="eyebrow text-signal">Sherehe</p>
        <h1 className="mt-3 font-serif text-4xl tracking-tight">
          You&rsquo;re offline
        </h1>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-muted">
          The party&rsquo;s still out there — we just can&rsquo;t reach it right
          now. Reconnect and try again.
        </p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-xl bg-ink px-6 py-3 text-sm font-medium text-paper transition hover:bg-ink/90"
        >
          Retry
        </Link>
      </div>
    </div>
  );
}
