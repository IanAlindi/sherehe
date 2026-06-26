"use client";

import { useCallback, useEffect, useRef } from "react";
import maplibregl from "maplibre-gl";
import { CATEGORY_META, type KenyaEvent } from "@/lib/types";
import type { Venue } from "@/lib/venues";
import { formatDate, formatPrice } from "@/lib/format";
import { thumb } from "@/lib/img";

// Free, no-key vector basemap (OpenMapTiles schema) — gives us building
// footprints with heights, plus place-name labels across the country. We
// restyle it to black & white and extrude the buildings into a 3D city.
const STYLE_URL = "https://tiles.openfreemap.org/styles/positron";

// Recolor every layer to black & white and add 3D extruded buildings.
function stylizeBW(map: maplibregl.Map) {
  const layers = map.getStyle()?.layers ?? [];
  for (const l of layers) {
    const id = l.id;
    try {
      if (l.type === "background") {
        map.setPaintProperty(id, "background-color", "#ffffff");
      } else if (l.source === "ne2_shaded") {
        // Natural-earth relief: keep only a faint grey wash for pencil texture.
        map.setPaintProperty(id, "raster-saturation", -1);
        map.setPaintProperty(id, "raster-opacity", 0.1);
      } else if (l.type === "fill") {
        if (/water/i.test(id)) {
          map.setPaintProperty(id, "fill-color", "#e4e4e4");
        } else if ((l as { "source-layer"?: string })["source-layer"] === "building") {
          map.setPaintProperty(id, "fill-color", "#f3f3f3");
          map.setPaintProperty(id, "fill-outline-color", "#c8c8c8");
        } else {
          map.setPaintProperty(id, "fill-color", "#f7f7f7");
        }
      } else if (l.type === "line") {
        const major = /motorway|trunk|primary|main|highway/i.test(id);
        map.setPaintProperty(id, "line-color", major ? "#2a2a2a" : "#a6a6a6");
      } else if (l.type === "symbol") {
        map.setPaintProperty(id, "text-color", "#161616");
        map.setPaintProperty(id, "text-halo-color", "#ffffff");
        map.setPaintProperty(id, "text-halo-width", 1.5);
      }
    } catch {
      /* layer may not support a property — ignore */
    }
  }

  // 3D extruded buildings — white blocks, shaded by the scene light so faces
  // read as a hand-sketched grey-scale city.
  if (!map.getLayer("building-3d")) {
    map.addLayer({
      id: "building-3d",
      type: "fill-extrusion",
      source: "openmaptiles",
      "source-layer": "building",
      minzoom: 12.5,
      paint: {
        "fill-extrusion-color": "#fcfcfc",
        "fill-extrusion-height": [
          "interpolate",
          ["linear"],
          ["zoom"],
          12.5,
          0,
          14,
          ["coalesce", ["get", "render_height"], ["get", "height"], 6],
        ],
        "fill-extrusion-base": [
          "coalesce",
          ["get", "render_min_height"],
          ["get", "min_height"],
          0,
        ],
        "fill-extrusion-opacity": 0.92,
      },
    });
  }
  map.setLight({
    anchor: "viewport",
    color: "#ffffff",
    intensity: 0.45,
    position: [1.5, 210, 28],
  });

  // Soft atmospheric horizon so the tilted 3D city fades into a hazy white sky.
  try {
    map.setSky({
      "sky-color": "#ffffff",
      "horizon-color": "#d7d7d7",
      "fog-color": "#ffffff",
      "fog-ground-blend": 0.55,
      "horizon-fog-blend": 0.5,
      "sky-horizon-blend": 0.7,
      "atmosphere-blend": 0.6,
    });
  } catch {
    /* sky unsupported — ignore */
  }
}

// White line-icons per category, drawn inside the poster pin (and as the
// fallback when an event has no poster / the poster fails to load).
const ICONS: Record<string, string> = {
  Concert:
    '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  Festival:
    '<polygon points="12 2 14.6 8.6 21.5 9 16 13.4 18 20.5 12 16.5 6 20.5 8 13.4 2.5 9 9.4 8.6"/>',
  Nightlife: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z"/>',
  Comedy:
    '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/>',
  Arts:
    '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
  Food:
    '<path d="M8 22h8"/><path d="M12 15v7"/><path d="M5 3h14l-1 7a6 6 0 0 1-12 0z"/>',
  Sports:
    '<path d="M7 4h10v4a5 5 0 0 1-10 0z"/><path d="M7 4H4v2a3 3 0 0 0 3 3"/><path d="M17 4h3v2a3 3 0 0 1-3 3"/><path d="M10 18h4v3h-4z"/><path d="M8 21h8"/>',
};

// Find the busiest area (most events within ~40km) so we can open zoomed in on
// it rather than showing the whole country half-empty.
function densestCluster(events: KenyaEvent[]): KenyaEvent[] {
  if (events.length <= 2) return events;
  const R = 0.35; // degrees (~38km)
  let best = events[0];
  let bestCount = -1;
  for (const a of events) {
    let n = 0;
    for (const b of events) {
      if (Math.abs(a.lat - b.lat) < R && Math.abs(a.lng - b.lng) < R) n++;
    }
    if (n > bestCount) {
      bestCount = n;
      best = a;
    }
  }
  return events.filter(
    (e) => Math.abs(e.lat - best.lat) < R && Math.abs(e.lng - best.lng) < R
  );
}

/** Centroid of the busiest cluster — our default map centre. */
function clusterCenter(events: KenyaEvent[]): { lng: number; lat: number } | null {
  if (!events.length) return null;
  const c = densestCluster(events);
  return {
    lng: c.reduce((s, e) => s + e.lng, 0) / c.length,
    lat: c.reduce((s, e) => s + e.lat, 0) / c.length,
  };
}

function popupHTML(e: KenyaEvent): string {
  const { day, month, time } = formatDate(e.date);
  const accent = CATEGORY_META[e.category].accent;
  const price = formatPrice(e.priceFrom, e.priceTo, e.currency).replace(
    "KES ",
    "KSh "
  );
  const img = thumb(e.image, 480, 300);
  const thumbEl = img
    ? `<div class="sx-pop__img" style="background-image:url('${img}')"></div>`
    : "";
  return `
    <div class="sx-pop">
      ${thumbEl}
      <div class="sx-pop__body">
        <span class="sx-pop__cat"><i style="background:${accent}"></i>${CATEGORY_META[e.category].label}</span>
        <p class="sx-pop__title">${e.title}</p>
        <p class="sx-pop__meta">${e.venue} · ${e.city}</p>
        <p class="sx-pop__meta"><b>${day} ${month}</b>${time ? " · " + time : ""} &nbsp;·&nbsp; ${price}</p>
      </div>
    </div>`;
}

export default function MapView({
  events,
  venues = [],
  showVenues = true,
  selectedId,
  hoveredId,
  onSelect,
  onHover,
  onVenueSelect,
}: {
  events: KenyaEvent[];
  venues?: Venue[];
  showVenues?: boolean;
  selectedId: string | null;
  hoveredId: string | null;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
  onVenueSelect?: (id: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const onScreenRef = useRef<Map<string, maplibregl.Marker>>(new Map());
  const venueMarkersRef = useRef<Map<string, maplibregl.Marker>>(new Map());
  const eventByIdRef = useRef<Map<string, KenyaEvent>>(new Map());
  const vcbRef = useRef(onVenueSelect);
  vcbRef.current = onVenueSelect;
  const popupRef = useRef<maplibregl.Popup | null>(null);
  const didFitRef = useRef(false);
  const hoveredRef = useRef<string | null>(null);
  const selectedRef = useRef<string | null>(null);
  const cbRef = useRef({ onSelect, onHover });
  cbRef.current = { onSelect, onHover };

  // Toggle hover/selected styling on whichever markers are currently on screen.
  const applyStates = useCallback(() => {
    onScreenRef.current.forEach((m, key) => {
      const cl = m.getElement().classList;
      cl.toggle("is-hover", key === hoveredRef.current);
      cl.toggle("is-active", key === selectedRef.current);
    });
  }, []);

  const buildPointEl = useCallback((e: KenyaEvent) => {
    const el = document.createElement("div");
    el.className = "sx-pin";
    // Gold pulse for events happening imminently (within ~22h).
    const t = Date.parse(e.date);
    if (Number.isFinite(t) && t >= Date.now() - 2 * 3600e3 && t <= Date.now() + 22 * 3600e3) {
      el.classList.add("is-soon");
    }

    const card = document.createElement("span");
    card.className = "sx-pin__card";
    // Category icon sits underneath as the fallback (shown if there's no poster
    // or the poster fails to load).
    card.innerHTML = `<svg class="sx-pin__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${
      ICONS[e.category] ?? ICONS.Concert
    }</svg>`;

    const src = thumb(e.image, 160, 190);
    if (src) {
      const img = document.createElement("img");
      img.className = "sx-pin__img";
      img.alt = "";
      img.decoding = "async";
      img.loading = "lazy";
      img.src = src;
      img.addEventListener("error", () => img.remove()); // reveal icon fallback
      card.appendChild(img);
    }

    const tail = document.createElement("span");
    tail.className = "sx-pin__tail";

    el.append(card, tail);
    el.addEventListener("mouseenter", () => cbRef.current.onHover(e.id));
    el.addEventListener("mouseleave", () => cbRef.current.onHover(null));
    el.addEventListener("click", (ev) => {
      ev.stopPropagation();
      cbRef.current.onSelect(e.id);
    });
    return el;
  }, []);

  // Init map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    // Default view: zoomed into the busiest cluster of events at city zoom so
    // the 3D buildings are visible immediately (hash, if present, overrides).
    const startMobile = window.innerWidth < 1024;
    const c0 = clusterCenter(events);
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: STYLE_URL,
      center: c0 ? [c0.lng, c0.lat] : [37.9, 0.5],
      zoom: c0 ? (startMobile ? 13.4 : 13.9) : 5.3,
      pitch: c0 ? 52 : 40,
      bearing: -16,
      hash: true, // deep-linkable #zoom/lat/lng/bearing/pitch
      attributionControl: { compact: true },
      maxZoom: 18,
      maxPitch: 68,
      minZoom: 4,
    });
    map.addControl(
      new maplibregl.NavigationControl({ visualizePitch: true }),
      "bottom-right"
    );
    map.on("load", () => {
      stylizeBW(map);
      // Keep the city above the bottom sheet (mobile) / beside the rail (desktop).
      const mobile = window.innerWidth < 1024;
      map.setPadding(
        mobile
          ? { top: 0, bottom: Math.round(window.innerHeight * 0.42), left: 0, right: 0 }
          : { top: 0, bottom: 0, left: 0, right: 120 }
      );
      map.resize();
    });
    popupRef.current = new maplibregl.Popup({
      closeButton: false,
      closeOnClick: false,
      offset: 16,
      className: "sx-popup",
      maxWidth: "248px",
    });
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Feed events into a clustered GeoJSON source; markers are rendered from it so
  // dense areas collapse into tap-to-expand clusters (no manual zoom wrestling).
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    eventByIdRef.current = new Map(events.map((e) => [e.id, e]));

    const add = () => {
      // Drop pins for events no longer present; add pins for new ones.
      const keep = new Set(events.map((e) => e.id));
      onScreenRef.current.forEach((m, id) => {
        if (!keep.has(id)) {
          m.remove();
          onScreenRef.current.delete(id);
        }
      });
      for (const e of events) {
        if (onScreenRef.current.has(e.id)) continue;
        const m = new maplibregl.Marker({
          element: buildPointEl(e),
          anchor: "bottom",
        })
          .setLngLat([e.lng, e.lat])
          .addTo(map);
        onScreenRef.current.set(e.id, m);
      }
      applyStates();

      // First load: if the user grants location and has events nearby, glide there.
      if (!didFitRef.current && events.length && !window.location.hash.slice(1)) {
        didFitRef.current = true;
        if (typeof navigator !== "undefined" && navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              const { latitude: ulat, longitude: ulng } = pos.coords;
              const near = events.filter(
                (e) => Math.abs(e.lat - ulat) < 0.6 && Math.abs(e.lng - ulng) < 0.6
              );
              if (!near.length) return;
              const nx = near.reduce((s, e) => s + e.lng, 0) / near.length;
              const ny = near.reduce((s, e) => s + e.lat, 0) / near.length;
              const mobile = window.innerWidth < 1024;
              map.easeTo({
                center: [nx, ny],
                zoom: mobile ? 13.4 : 14,
                pitch: 55,
                bearing: -16,
                duration: 1500,
              });
            },
            () => {},
            { enableHighAccuracy: false, timeout: 5000, maximumAge: 600000 }
          );
        }
      }
    };

    if (map.isStyleLoaded()) add();
    else map.once("load", add);
  }, [events, buildPointEl, applyStates]);

  // Venue (club) markers — always-on "book a table" pins, distinct from events.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const add = () => {
      venueMarkersRef.current.forEach((m) => m.remove());
      venueMarkersRef.current.clear();
      if (!showVenues) return;
      for (const v of venues) {
        const el = document.createElement("div");
        el.className = "sx-venue";
        el.title = `${v.name} · tables`;
        el.innerHTML = `<span class="sx-venue__badge"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h14l-7 8z"/><path d="M12 12v7"/><path d="M8 21h8"/></svg></span>`;
        el.addEventListener("click", (ev) => {
          ev.stopPropagation();
          vcbRef.current?.(v.id);
        });
        const m = new maplibregl.Marker({ element: el, anchor: "center" })
          .setLngLat([v.lng, v.lat])
          .addTo(map);
        venueMarkersRef.current.set(v.id, m);
      }
    };
    if (map.isStyleLoaded()) add();
    else map.once("load", add);
  }, [venues, showVenues]);

  // Hover preview popup (driven by hoveredId, so list hover works too)
  useEffect(() => {
    hoveredRef.current = hoveredId;
    applyStates();
    const map = mapRef.current;
    const popup = popupRef.current;
    if (!map || !popup) return;
    const e = events.find((x) => x.id === hoveredId);
    if (e && hoveredId !== selectedId) {
      popup.setLngLat([e.lng, e.lat]).setHTML(popupHTML(e)).addTo(map);
    } else {
      popup.remove();
    }
  }, [hoveredId, selectedId, events, applyStates]);

  // Highlight + smoothly fly to selection
  useEffect(() => {
    selectedRef.current = selectedId;
    applyStates();
    const map = mapRef.current;
    if (!map || !selectedId) return;
    const e = events.find((x) => x.id === selectedId);
    if (!e) return;
    // Offset the centre so the pin lands clear of the detail UI: above the
    // bottom sheet on mobile, beside the bottom-left card on desktop.
    const mobile = window.innerWidth < 1024;
    map.flyTo({
      center: [e.lng, e.lat],
      zoom: Math.max(map.getZoom(), 15.5), // close enough to reveal 3D buildings
      pitch: 55,
      duration: 1600,
      curve: 1.42,
      easing: (t) => 1 - Math.pow(1 - t, 3),
      essential: true,
      offset: mobile ? [0, -window.innerHeight * 0.2] : [-60, 20],
    });
  }, [selectedId, events, applyStates]);

  return <div ref={containerRef} className="sx-map absolute inset-0" />;
}
