"use client";

import { useEffect, useState } from "react";

type Wx = { tmax: number; rain: number };
const cache = new Map<string, Wx | null>();

// Forecast for the event's day & location via the free Open-Meteo API
// (no key, forecasts up to ~16 days out). Renders nothing when out of range
// or unavailable — purely additive.
export default function WeatherChip({
  lat,
  lng,
  date,
}: {
  lat: number;
  lng: number;
  date: string;
}) {
  const [wx, setWx] = useState<Wx | null>(null);

  useEffect(() => {
    const d = new Date(date);
    const days = (d.getTime() - Date.now()) / 86400e3;
    if (isNaN(d.getTime()) || days < -0.5 || days > 14) return;
    // The feed's dates carry +03:00, so the first 10 chars are the local day.
    const day = /^\d{4}-\d{2}-\d{2}/.test(date)
      ? date.slice(0, 10)
      : d.toISOString().slice(0, 10);
    const key = `${lat.toFixed(2)},${lng.toFixed(2)},${day}`;
    if (cache.has(key)) {
      setWx(cache.get(key) ?? null);
      return;
    }
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}` +
      `&daily=temperature_2m_max,precipitation_probability_max` +
      `&timezone=Africa%2FNairobi&start_date=${day}&end_date=${day}`;
    fetch(url)
      .then((r) => r.json())
      .then((j) => {
        const tmax = j?.daily?.temperature_2m_max?.[0];
        const rain = j?.daily?.precipitation_probability_max?.[0];
        const v: Wx | null = Number.isFinite(tmax)
          ? { tmax: Math.round(tmax), rain: Number.isFinite(rain) ? rain : 0 }
          : null;
        cache.set(key, v);
        setWx(v);
      })
      .catch(() => cache.set(key, null));
  }, [lat, lng, date]);

  if (!wx) return null;
  const rainy = wx.rain >= 50;

  return (
    <span className="inline-flex items-center gap-1.5 text-ink">
      {rainy ? (
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-signal" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M20 16.6A5 5 0 0 0 18 7h-1.3A8 8 0 1 0 4 15.3" />
          <path d="M8 19v2M12 20v2M16 19v2" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-signal" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      )}
      {wx.tmax}°{rainy || wx.rain >= 20 ? ` · ${wx.rain}% rain` : ""}
    </span>
  );
}
