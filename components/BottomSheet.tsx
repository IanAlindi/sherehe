"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

// Visible height as a fraction of the viewport: peek · half · full.
const SNAPS = [0.17, 0.54, 0.92];

/**
 * A draggable, snapping bottom sheet for the mobile layout. Drag the handle to
 * move between peek / half / full; `hidden` slides it fully off-screen (used
 * while the detail card is open). Controlled snap so the parent can drive it.
 */
export default function BottomSheet({
  snapIndex,
  onSnapIndexChange,
  hidden = false,
  children,
}: {
  snapIndex: number;
  onSnapIndexChange: (i: number) => void;
  hidden?: boolean;
  children: ReactNode;
}) {
  const [vh, setVh] = useState(0);
  const [drag, setDrag] = useState<number | null>(null);
  const start = useRef<{ y: number; base: number } | null>(null);

  useEffect(() => {
    const update = () => setVh(window.innerHeight);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  if (!vh) return null;

  const full = vh * SNAPS[SNAPS.length - 1]; // sheet element height
  const visible = (i: number) => vh * SNAPS[i];
  const translateFor = (i: number) => full - visible(i);
  const minTranslate = 0; // fully open
  const maxTranslate = full - visible(0); // peek

  const base = hidden ? full + 60 : translateFor(snapIndex);
  const translate = drag ?? base;

  const onDown = (e: React.PointerEvent) => {
    start.current = { y: e.clientY, base };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    setDrag(base);
  };
  const onMove = (e: React.PointerEvent) => {
    if (!start.current) return;
    const next = start.current.base + (e.clientY - start.current.y);
    setDrag(Math.max(minTranslate, Math.min(next, maxTranslate)));
  };
  const onUp = () => {
    if (drag == null) return;
    const v = full - drag;
    let best = 0;
    let bd = Infinity;
    SNAPS.forEach((f, i) => {
      const d = Math.abs(vh * f - v);
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    setDrag(null);
    start.current = null;
    onSnapIndexChange(best);
  };

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-30 lg:hidden"
      style={{
        height: full,
        transform: `translateY(${translate}px)`,
        transition: drag == null ? "transform .38s cubic-bezier(.22,1,.36,1)" : "none",
      }}
    >
      <div className="flex h-full flex-col overflow-hidden rounded-t-[1.4rem] border border-line bg-paper shadow-[0_-14px_44px_-14px_rgba(26,23,20,0.4)]">
        <div
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          className="shrink-0 touch-none cursor-grab pb-1 pt-3 active:cursor-grabbing"
        >
          <div className="mx-auto h-1.5 w-10 rounded-full bg-line" />
        </div>
        {children}
      </div>
    </div>
  );
}
