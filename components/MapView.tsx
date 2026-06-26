"use client";

import { useCallback, useEffect, useRef } from "react";
import maplibregl from "maplibre-gl";
import { CATEGORY_META, type KenyaEvent } from "@/lib/types";
import { formatDate, formatPrice } from "@/lib/format";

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
}

function thumbUrl(e: KenyaEvent): string | undefined {
  if (!e.image) return undefined;
  // Smaller variant for the pin where the host supports it.
  return e.image.includes("images.unsplash.com")
    ? e.image.replace("w=1200", "w=240")
    : e.image;
}

// White line-icons per category, drawn inside the red pin badge.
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

// Snapchat-style preview pin: a small rounded poster thumbnail with a pointer.
function pinHTML(e: KenyaEvent): string {
  const thumb = thumbUrl(e);
  const icon = ICONS[e.category] ?? ICONS.Concert;
  const card = thumb
    ? `<span class="sx-pin__card" style="background-image:url('${thumb}')"></span>`
    : `<span class="sx-pin__card sx-pin__card--empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icon}</svg></span>`;
  return `<span class="sx-pin__ring"></span>${card}<span class="sx-pin__tail"></span>`;
}

// Clustering source id + helpers.
const SRC = "events";

function toFeatureCollection(
  events: KenyaEvent[]
): GeoJSON.FeatureCollection<GeoJSON.Point, { id: string }> {
  return {
    type: "FeatureCollection",
    features: events.map((e) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [e.lng, e.lat] },
      properties: { id: e.id },
    })),
  };
}

function clusterHTML(count: number): string {
  return `<span class="sx-cluster__stack"></span><span class="sx-cluster__face"><span class="sx-cluster__n">${count}</span><span class="sx-cluster__label">events</span></span>`;
}

function popupHTML(e: KenyaEvent): string {
  const { day, month, time } = formatDate(e.date);
  const accent = CATEGORY_META[e.category].accent;
  const price = formatPrice(e.priceFrom, e.priceTo, e.currency).replace(
    "KES ",
    "KSh "
  );
  const thumb = e.image
    ? `<div class="sx-pop__img" style="background-image:url('${e.image.replace(
        "w=1200",
        "w=480"
      )}')"></div>`
    : "";
  return `
    <div class="sx-pop">
      ${thumb}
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
  selectedId,
  hoveredId,
  onSelect,
  onHover,
}: {
  events: KenyaEvent[];
  selectedId: string | null;
  hoveredId: string | null;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const onScreenRef = useRef<Map<string, maplibregl.Marker>>(new Map());
  const eventByIdRef = useRef<Map<string, KenyaEvent>>(new Map());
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
    el.innerHTML = pinHTML(e);
    el.addEventListener("mouseenter", () => cbRef.current.onHover(e.id));
    el.addEventListener("mouseleave", () => cbRef.current.onHover(null));
    el.addEventListener("click", (ev) => {
      ev.stopPropagation();
      cbRef.current.onSelect(e.id);
    });
    return el;
  }, []);

  const buildClusterEl = useCallback(
    (count: number, clusterId: number, coords: [number, number]) => {
      const el = document.createElement("div");
      el.className = "sx-cluster";
      el.innerHTML = clusterHTML(count);
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const map = mapRef.current;
        if (!map) return;
        const src = map.getSource(SRC) as maplibregl.GeoJSONSource | undefined;
        const fallback = () =>
          map.easeTo({ center: coords, zoom: map.getZoom() + 2, duration: 700 });
        if (!src) return fallback();
        src
          .getClusterExpansionZoom(clusterId)
          .then((zoom) =>
            map.easeTo({
              center: coords,
              zoom: Math.min((zoom ?? map.getZoom()) + 0.3, 17),
              pitch: 55,
              duration: 750,
            })
          )
          .catch(fallback);
      });
      return el;
    },
    []
  );

  // Rebuild the on-screen markers from the clustered source (called on move/zoom).
  const updateMarkers = useCallback(() => {
    const map = mapRef.current;
    if (!map || !map.getSource(SRC) || !map.isSourceLoaded(SRC)) return;
    const next = new Map<string, maplibregl.Marker>();
    const features = map.querySourceFeatures(SRC);
    for (const f of features) {
      const p = (f.properties ?? {}) as {
        cluster?: boolean;
        cluster_id?: number;
        point_count?: number;
        id?: string;
      };
      const coords = (f.geometry as GeoJSON.Point).coordinates as [number, number];
      if (p.cluster) {
        const key = `cluster_${p.cluster_id}`;
        if (next.has(key)) continue;
        let m = onScreenRef.current.get(key);
        if (!m) {
          const el = buildClusterEl(p.point_count ?? 0, p.cluster_id!, coords);
          m = new maplibregl.Marker({ element: el }).setLngLat(coords);
        }
        next.set(key, m);
      } else if (p.id) {
        if (next.has(p.id)) continue;
        let m = onScreenRef.current.get(p.id);
        if (!m) {
          const e = eventByIdRef.current.get(p.id);
          if (!e) continue;
          m = new maplibregl.Marker({
            element: buildPointEl(e),
            anchor: "bottom",
          }).setLngLat([e.lng, e.lat]);
        }
        next.set(p.id, m);
      }
    }
    next.forEach((m, key) => {
      if (!onScreenRef.current.has(key)) m.addTo(map);
    });
    onScreenRef.current.forEach((m, key) => {
      if (!next.has(key)) m.remove();
    });
    onScreenRef.current = next;
    applyStates();
  }, [applyStates, buildClusterEl, buildPointEl]);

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
      zoom: c0 ? (startMobile ? 12.3 : 12.9) : 5.3,
      pitch: c0 ? 50 : 40,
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
    const data = toFeatureCollection(events);

    const onData = (e: maplibregl.MapSourceDataEvent) => {
      if (e.sourceId === SRC && map.isSourceLoaded(SRC)) updateMarkers();
    };

    const setup = () => {
      const existing = map.getSource(SRC) as maplibregl.GeoJSONSource | undefined;
      if (existing) {
        existing.setData(data);
        updateMarkers();
        return;
      }
      map.addSource(SRC, {
        type: "geojson",
        data,
        cluster: true,
        clusterMaxZoom: 14,
        clusterRadius: 60,
      });
      // Invisible layers so the source actually loads tiles — querySourceFeatures
      // returns nothing for a source no layer references.
      map.addLayer({
        id: "ev-clusters",
        type: "circle",
        source: SRC,
        filter: ["has", "point_count"],
        paint: { "circle-radius": 1, "circle-opacity": 0 },
      });
      map.addLayer({
        id: "ev-points",
        type: "circle",
        source: SRC,
        filter: ["!", ["has", "point_count"]],
        paint: { "circle-radius": 1, "circle-opacity": 0 },
      });
      map.on("moveend", updateMarkers);
      map.on("data", onData);
      updateMarkers();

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
                zoom: mobile ? 12.8 : 13.4,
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

    if (map.isStyleLoaded()) setup();
    else map.once("load", setup);
  }, [events, updateMarkers]);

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
