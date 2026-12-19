"use client";

import L from "leaflet";
import { useEffect, useRef } from "react";
import { Maximize2, Minus, Plus } from "lucide-react";
import { getDestinationImage } from "@/lib/destination-images/client";
import { destroyLeafletMap } from "@/lib/destroy-leaflet-map";
import { NO_INSETS, type MapInsets } from "@/lib/map-insets";
import { BASEMAP } from "@/lib/map-tiles";
import type { Destination, ItineraryStop } from "@/types/travel";

export type ItineraryMapStop = {
  stop: ItineraryStop;
  destination: Destination;
};

/** The place Local Perspectives is showing, pinned even if it isn't in the plan yet. */
export type PerspectiveMapPreview = {
  destination: Destination;
  /** The synthetic persona's department, drawn as an approximate area around its capital. */
  personaDepartment?: { name: string; lat: number; lng: number };
};

type ItineraryMapProps = {
  /** Scheduled stops — numbered in day/order sequence and joined by a dashed line. */
  stops: ItineraryMapStop[];
  /** Approved places not on a day yet. */
  readyToSchedule?: Destination[];
  /** Undecided suggestions. */
  suggested?: Destination[];
  focusedDestinationId?: string | null;
  /** Changes on every focus request, so re-selecting the same place re-centers. */
  focusRequest?: number;
  /** Changes when the plan should be framed again. */
  fitRequest?: number;
  onSelectDestination?: (destinationId: string) => void;
  insets?: MapInsets;
  /** Local Perspectives preview (not part of the plan, so it never changes the framing). */
  perspective?: PerspectiveMapPreview | null;
};

/** Radius of the approximate "persona's department" highlight. */
const PERSONA_DEPARTMENT_RADIUS_M = 14_000;

// Roughly centers El Salvador when there's nothing to fit bounds to yet.
const EL_SALVADOR_CENTER: [number, number] = [13.7942, -88.8965];
const DEFAULT_ZOOM = 8;
const EDGE_PADDING = 28;
/** How long after a reframe a layout change still counts as "settling". */
const SETTLE_WINDOW_MS = 1500;
/** Lets a panel opened together with new results be measured before framing. */
const FIT_DELAY_MS = 120;

/**
 * Runs `fn` now, or after the current zoom animation ends. Leaflet ignores a
 * new view requested while it's animating a zoom, so a reframe issued
 * mid-animation would otherwise be silently dropped.
 */
function whenZoomIdle(map: L.Map, fn: () => void) {
  if ((map as L.Map & { _animatingZoom?: boolean })._animatingZoom) map.once("zoomend", fn);
  else fn();
}

// Brand colors only, cycling by day so a multi-day itinerary's sequence is
// readable at a glance (lime needs a dark label for contrast; the others don't).
const DAY_COLOR_CYCLE = ["#1129D3", "#162542", "#D2FF43"];

function getDayColor(day: number): string {
  return DAY_COLOR_CYCLE[(day - 1) % DAY_COLOR_CYCLE.length];
}

function getLabelColor(background: string): string {
  return background === "#D2FF43" ? "#162542" : "#FFFFFF";
}

const iconCache = new Map<string, L.DivIcon>();

function cachedIcon(key: string, create: () => L.DivIcon): L.DivIcon {
  const existing = iconCache.get(key);
  if (existing) return existing;
  const icon = create();
  iconCache.set(key, icon);
  return icon;
}

function numberedIcon(order: number, day: number): L.DivIcon {
  return cachedIcon(`stop-${order}-${day}`, () => {
    const background = getDayColor(day);
    const color = getLabelColor(background);
    return L.divIcon({
      html: `<div class="kai-map-marker" style="background:${background};color:${color}">${order}</div>`,
      className: "kai-map-marker-wrapper",
      iconSize: [26, 26],
      iconAnchor: [13, 13],
      popupAnchor: [0, -14],
    });
  });
}

function pinIcon(kind: "ready" | "suggested" | "perspective"): L.DivIcon {
  const size = kind === "suggested" ? 14 : 18;
  return cachedIcon(`pin-${kind}`, () =>
    L.divIcon({
      html: `<div class="kai-map-pin kai-map-pin--${kind}"></div>`,
      className: "kai-map-marker-wrapper",
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
      popupAnchor: [0, -10],
    }),
  );
}

function hasCoordinates(destination: Destination): boolean {
  return destination.latitude !== undefined && destination.longitude !== undefined;
}

function toLatLng(destination: Destination): [number, number] {
  return [destination.latitude as number, destination.longitude as number];
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
}

/** Built when the popup opens (not when the marker is created), so photos that load later still appear. */
function popupHtml(title: string, status: string, destination: Destination): () => string {
  return () => popupContent(title, status, destination);
}

function popupContent(title: string, status: string, destination: Destination): string {
  const photo = getDestinationImage(destination.id);
  const photoHtml = photo
    ? `<img src="${escapeHtml(photo.url)}" alt="${escapeHtml(photo.alt || destination.name)}" loading="lazy" referrerpolicy="no-referrer" style="width:100%;height:96px;object-fit:cover;border-radius:8px;margin-bottom:4px" />`
    : "";
  return `<div class="space-y-1">${photoHtml}
    <p class="text-sm font-semibold text-navy">${escapeHtml(title)}</p>
    <p class="text-xs font-semibold text-blue">${escapeHtml(status)}</p>
    <p class="text-xs text-navy/60">${escapeHtml(destination.location)}</p>
    <p class="text-xs text-navy/60">${escapeHtml(destination.estimatedVisitDuration)}</p>
  </div>`;
}

/** Splits the plan into the three marker layers, each place appearing once. */
function deriveLayers(
  stops: ItineraryMapStop[],
  readyToSchedule: Destination[],
  suggested: Destination[],
) {
  const sortedStops = stops
    .filter(({ destination }) => hasCoordinates(destination))
    .sort((a, b) => a.stop.day - b.stop.day || a.stop.order - b.stop.order);
  const plannedIds = new Set(sortedStops.map(({ destination }) => destination.id));
  const readyPins = readyToSchedule.filter((d) => hasCoordinates(d) && !plannedIds.has(d.id));
  const readyIds = new Set(readyPins.map((d) => d.id));
  const suggestedPins = suggested.filter(
    (d) => hasCoordinates(d) && !plannedIds.has(d.id) && !readyIds.has(d.id),
  );
  const routePositions = sortedStops.map(({ destination }) => toLatLng(destination));
  // Frame what the traveler committed to once there is any; otherwise the suggestions.
  const framedPoints =
    routePositions.length + readyPins.length > 0
      ? [...routePositions, ...readyPins.map(toLatLng)]
      : suggestedPins.map(toLatLng);
  return { sortedStops, readyPins, suggestedPins, routePositions, framedPoints };
}

function parsePoints(key: string): [number, number][] {
  if (!key) return [];
  return key.split(";").map((pair) => {
    const [lat, lng] = pair.split(",").map(Number);
    return [lat, lng];
  });
}

/** The map center that puts `latlng` in the middle of the part of the map not covered by panels. */
function centerForVisibleArea(map: L.Map, latlng: L.LatLngExpression, zoom: number, insets: MapInsets) {
  const shift = L.point((insets.right - insets.left) / 2, (insets.bottom - insets.top) / 2);
  return map.unproject(map.project(latlng, zoom).add(shift), zoom);
}

function visibleAreaIsUsable(map: L.Map, insets: MapInsets): boolean {
  const size = map.getSize();
  return size.x - insets.left - insets.right > 120 && size.y - insets.top - insets.bottom > 120;
}

function fitToPoints(map: L.Map, points: [number, number][], insets: MapInsets) {
  const effective = visibleAreaIsUsable(map, insets) ? insets : NO_INSETS;
  if (points.length === 0) {
    map.setView(centerForVisibleArea(map, EL_SALVADOR_CENTER, DEFAULT_ZOOM, effective), DEFAULT_ZOOM);
  } else if (points.length === 1) {
    map.setView(centerForVisibleArea(map, points[0], 11, effective), 11);
  } else {
    map.fitBounds(L.latLngBounds(points), {
      paddingTopLeft: [effective.left + EDGE_PADDING, effective.top + EDGE_PADDING],
      paddingBottomRight: [effective.right + EDGE_PADDING, effective.bottom + EDGE_PADDING],
      maxZoom: 11,
    });
  }
}

/**
 * Plots the plan on a map of El Salvador: numbered markers for scheduled
 * stops (colored by day) joined by a dashed line in planned order, plus pins
 * for approved-but-unscheduled places and undecided suggestions. The line is
 * a visual aid only — not a driving route, distance, or travel-time estimate.
 *
 * Lifecycle: the Leaflet map is created in an effect and destroyed in that
 * same effect's cleanup. React runs effect cleanups without unmounting in two
 * places — Strict Mode in development, and Next.js's <Activity> (Cache
 * Components) when a route is hidden on navigation and shown again. Creating
 * and destroying symmetrically in one effect means every hide/show cycle gets
 * a fresh, complete map; the effects after it then re-add markers and the
 * view. (react-leaflet's MapContainer creates the map in a ref callback but
 * removes it in an effect, so after such a cycle it kept using a removed map —
 * the "appendChild" / "Map container is being reused" crashes.)
 */
export function ItineraryMap({
  stops,
  readyToSchedule = [],
  suggested = [],
  focusedDestinationId,
  focusRequest,
  fitRequest,
  onSelectDestination,
  insets = NO_INSETS,
  perspective = null,
}: ItineraryMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const groupRef = useRef<L.LayerGroup | null>(null);
  const markersRef = useRef(new Map<string, L.Marker>());
  const handledFocusRequest = useRef<number | undefined>(undefined);
  const lastFitAt = useRef(0);
  const latest = useRef({ insets, onSelectDestination, fitKey: "" });

  const { framedPoints } = deriveLayers(stops, readyToSchedule, suggested);
  const fitKey = framedPoints.map((point) => point.join(",")).join(";");
  const isEmpty = stops.length + readyToSchedule.length + suggested.length === 0 && !perspective;

  // Latest values for imperative Leaflet callbacks (resize, popups, clicks).
  useEffect(() => {
    latest.current = { insets, onSelectDestination, fitKey };
  });

  // 1. Map lifecycle — create and destroy in one effect (see above).
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const map = L.map(container, {
      center: EL_SALVADOR_CENTER,
      zoom: DEFAULT_ZOOM,
      zoomControl: false,
      attributionControl: false,
    });
    map.setMaxZoom(BASEMAP.maxZoom);
    BASEMAP.layers.forEach((layer) => {
      L.tileLayer(layer.url, {
        maxNativeZoom: layer.maxNativeZoom,
        maxZoom: BASEMAP.maxZoom,
        referrerPolicy: BASEMAP.referrerPolicy,
      }).addTo(map);
    });
    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    groupRef.current = group;
    const markers = markersRef.current;

    // Panels opening/closing, sheets resizing and viewport changes resize the
    // container without a window resize; keep Leaflet's size in sync. If the
    // map was laid out while hidden, frame the plan once it becomes visible.
    let wasHidden = container.clientWidth === 0;
    const observer = new ResizeObserver(() => {
      if (mapRef.current !== map) return;
      map.invalidateSize({ pan: false });
      const isHidden = container.clientWidth === 0;
      if (wasHidden && !isHidden) {
        fitToPoints(map, parsePoints(latest.current.fitKey), latest.current.insets);
      }
      wasHidden = isHidden;
    });
    observer.observe(container);

    return () => {
      observer.disconnect();
      destroyLeafletMap(map);
      markers.clear();
      if (mapRef.current === map) {
        mapRef.current = null;
        groupRef.current = null;
      }
    };
  }, []);

  // 2. Markers and route — rebuilt when the plan changes (and after every map re-creation).
  useEffect(() => {
    const map = mapRef.current;
    const group = groupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const markers = markersRef.current;
    markers.clear();

    const { sortedStops, readyPins, suggestedPins, routePositions } = deriveLayers(
      stops,
      readyToSchedule,
      suggested,
    );

    if (routePositions.length > 1) {
      L.polyline(routePositions, { color: "#1129D3", weight: 3.5, opacity: 0.85, dashArray: "6 8" }).addTo(group);
    }

    const addMarker = (id: string, latlng: [number, number], icon: L.DivIcon, html: () => string, zIndexOffset = 0) => {
      const marker = L.marker(latlng, { icon, zIndexOffset })
        .bindPopup(html, { className: "kai-map-popup" })
        .on("click", () => latest.current.onSelectDestination?.(id))
        .addTo(group);
      // Keep popups clear of the floating panels when they auto-pan into view.
      const options = marker.getPopup()!.options;
      Object.defineProperty(options, "autoPanPaddingTopLeft", {
        get: () => L.point(latest.current.insets.left + 16, latest.current.insets.top + 16),
      });
      Object.defineProperty(options, "autoPanPaddingBottomRight", {
        get: () => L.point(latest.current.insets.right + 16, latest.current.insets.bottom + 16),
      });
      markers.set(id, marker);
    };

    suggestedPins.forEach((d) => addMarker(d.id, toLatLng(d), pinIcon("suggested"), popupHtml(d.name, "Suggested", d)));
    readyPins.forEach((d) =>
      addMarker(d.id, toLatLng(d), pinIcon("ready"), popupHtml(d.name, "Approved · not scheduled yet", d)),
    );
    sortedStops.forEach(({ stop, destination }, index) =>
      addMarker(
        destination.id,
        toLatLng(destination),
        numberedIcon(index + 1, stop.day),
        popupHtml(`${index + 1}. ${destination.name}`, `Planned · Day ${stop.day}`, destination),
        1000,
      ),
    );

    // Local Perspectives: the place on the card (its own pin unless it's already
    // on the map) and, faintly, the synthetic persona's department.
    if (perspective && hasCoordinates(perspective.destination)) {
      const target = perspective.destination;
      const home = perspective.personaDepartment;
      if (home) {
        const style = { color: "#d2ff43", weight: 1.5, opacity: 0.7, dashArray: "4 6", interactive: false };
        L.circle([home.lat, home.lng], { ...style, radius: PERSONA_DEPARTMENT_RADIUS_M, fillColor: "#d2ff43", fillOpacity: 0.08 })
          .bindTooltip(`Synthetic persona's department: ${escapeHtml(home.name)} (approximate)`, { sticky: true })
          .addTo(group);
        L.polyline([[home.lat, home.lng], toLatLng(target)], style).addTo(group);
      }
      if (!markers.has(target.id)) {
        addMarker(
          target.id,
          toLatLng(target),
          pinIcon("perspective"),
          popupHtml(target.name, "Local Perspective · synthetic persona", target),
          500,
        );
      }
    }
  }, [stops, readyToSchedule, suggested, perspective]);

  // 3. Framing — when the set of places changes, on request, and after re-creation.
  // Slightly deferred: new results usually open a panel in the same moment,
  // and framing should use the uncovered area after that panel is measured.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    lastFitAt.current = Date.now();
    const timer = setTimeout(() => {
      if (mapRef.current !== map) return;
      whenZoomIdle(map, () => fitToPoints(map, parsePoints(latest.current.fitKey), latest.current.insets));
    }, FIT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [fitKey, fitRequest]);

  // Backup for slower layouts: if the uncovered area changes shortly after a
  // reframe (panels still settling), frame again. Later panel toggles leave
  // the view alone so the map doesn't move under the traveler.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || Date.now() - lastFitAt.current > SETTLE_WINDOW_MS) return;
    whenZoomIdle(map, () => {
      if (mapRef.current === map) fitToPoints(map, parsePoints(latest.current.fitKey), latest.current.insets);
    });
  }, [insets]);

  // 4. Focus — fly to a place selected in a list (each request handled once).
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusedDestinationId || focusRequest === handledFocusRequest.current) return;
    handledFocusRequest.current = focusRequest;

    const marker = markersRef.current.get(focusedDestinationId);
    if (!marker) return;

    map.invalidateSize({ pan: false });
    const currentInsets = latest.current.insets;
    const effective = visibleAreaIsUsable(map, currentInsets) ? currentInsets : NO_INSETS;
    const zoom = Math.max(map.getZoom(), 10);
    const target = centerForVisibleArea(map, marker.getLatLng(), zoom, effective);

    if (map.getContainer().clientWidth === 0) {
      map.setView(target, zoom);
      marker.openPopup();
      return;
    }
    map.once("moveend", () => {
      if (mapRef.current === map) marker.openPopup();
    });
    map.flyTo(target, zoom, { duration: 0.6 });
  }, [focusedDestinationId, focusRequest]);

  const controlButton =
    "size-9 grid place-items-center text-pale hover:bg-navy-700 hover:text-lime transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-lime";

  return (
    <div className="relative h-full w-full">
      <div
        ref={containerRef}
        className="absolute inset-0 isolate"
        style={{ backgroundColor: BASEMAP.backgroundColor }}
        aria-label="Map of your El Salvador plan"
      />

      <div
        className="absolute z-10 flex flex-col overflow-hidden rounded-[14px] border border-line bg-navy/90 backdrop-blur shadow-lg transition-[top,right] duration-200"
        style={{ top: insets.top + 12, right: insets.right + 12 }}
      >
        <button type="button" aria-label="Zoom in" className={controlButton} onClick={() => mapRef.current?.zoomIn()}>
          <Plus className="size-4" strokeWidth={2.25} />
        </button>
        <button
          type="button"
          aria-label="Zoom out"
          className={`${controlButton} border-t border-line`}
          onClick={() => mapRef.current?.zoomOut()}
        >
          <Minus className="size-4" strokeWidth={2.25} />
        </button>
        <button
          type="button"
          aria-label="Show the whole plan"
          title="Show the whole plan"
          className={`${controlButton} border-t border-line`}
          onClick={() => {
            const map = mapRef.current;
            if (map) fitToPoints(map, parsePoints(fitKey), insets);
          }}
        >
          <Maximize2 className="size-4" strokeWidth={2.25} />
        </button>
      </div>

      <p
        className="absolute z-10 max-w-[min(30rem,calc(100%-1.5rem))] rounded-md bg-white/85 px-1.5 py-0.5 text-right text-[10px] leading-4 text-navy/80 transition-[bottom,right] duration-200"
        style={{ bottom: insets.bottom + 6, right: insets.right + 8 }}
      >
        <a href="https://leafletjs.com" target="_blank" rel="noreferrer" className="hover:underline">
          Leaflet
        </a>{" "}
        | Powered by{" "}
        <a href="https://www.esri.com" target="_blank" rel="noreferrer" className="text-blue hover:underline">
          Esri
        </a>{" "}
        | Esri, HERE, Garmin, &copy;{" "}
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noreferrer"
          className="text-blue hover:underline"
        >
          OpenStreetMap
        </a>{" "}
        contributors, GIS User Community
      </p>

      {isEmpty && (
        <div
          className="pointer-events-none absolute z-10 flex items-center justify-center p-4"
          style={{ top: insets.top, right: insets.right, bottom: insets.bottom, left: insets.left }}
        >
          <p className="rounded-full bg-navy/90 border border-line px-4 py-2 text-center text-xs font-medium text-pale shadow-lg">
            Places appear here as Kai suggests them.
          </p>
        </div>
      )}
    </div>
  );
}
