"use client";

import { useSyncExternalStore } from "react";
import type { KenyaEvent } from "./types";

// On-device store of events the user wants to be reminded about. We keep a full
// snapshot of each event (not just its id) so the calendar survives even when
// the event rolls off the live feeds.
const KEY = "sherehe:saved:v1";
type Store = Record<string, KenyaEvent>;

let cache: Store | null = null;
const listeners = new Set<() => void>();
const EMPTY: Store = {};

function read(): Store {
  if (cache) return cache;
  if (typeof window === "undefined") return EMPTY;
  try {
    cache = JSON.parse(localStorage.getItem(KEY) || "{}") as Store;
  } catch {
    cache = {};
  }
  return cache;
}

function write(next: Store) {
  cache = next;
  if (typeof window !== "undefined") {
    localStorage.setItem(KEY, JSON.stringify(next));
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null; // force re-read from the other tab's write
      l();
    }
  };
  if (typeof window !== "undefined") window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    if (typeof window !== "undefined")
      window.removeEventListener("storage", onStorage);
  };
}

export function toggleSaved(e: KenyaEvent) {
  const next = { ...read() };
  if (next[e.id]) delete next[e.id];
  else next[e.id] = e;
  write(next);
}

export function removeSaved(id: string) {
  const next = { ...read() };
  delete next[id];
  write(next);
}

export function useSavedMap(): Store {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function useSavedList(): KenyaEvent[] {
  const map = useSavedMap();
  return Object.values(map).sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );
}

export function useIsSaved(id: string): boolean {
  return Boolean(useSavedMap()[id]);
}
