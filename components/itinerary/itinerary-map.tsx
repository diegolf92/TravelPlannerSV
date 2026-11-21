"use client";

import L from "leaflet";
import { useEffect } from "react";
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from "react-leaflet";
import type { Destination, ItineraryStop } from "@/types/travel";

export type ItineraryMapStop = {
  stop: ItineraryStop;
  destination: Destination;
};

type ItineraryMapProps = {
  stops: ItineraryMapStop[];
};

// Roughly centers El Salvador when there's nothing to fit bounds to yet.
const EL_SALVADOR_CENTER: [number, number] = [13.7942, -88.8965];
const DEFAULT_ZOOM = 8;

// Brand colors only, cycling by day so a multi-day itinerary's sequence is
// readable at a glance (lime needs a dark label for contrast; the others don't).
const DAY_COLOR_CYCLE = ["#1129D3", "#162542", "#D2FF43"];

function getDayColor(day: number): string {
  return DAY_COLOR_CYCLE[(day - 1) % DAY_COLOR_CYCLE.length];
}

function getLabelColor(background: string): string {
  return background === "#D2FF43" ? "#162542" : "#FFFFFF";
}

function createNumberedIcon(order: number, day: number): L.DivIcon {
  const background = getDayColor(day);
  const color = getLabelColor(background);
  return L.divIcon({
    html: `<div class="kai-map-marker" style="background:${background};color:${color}">${order}</div>`,
    className: "kai-map-marker-wrapper",
    iconSize: [26, 26],
    iconAnchor: [13, 13],
    popupAnchor: [0, -14],
  });
}

/** Keeps the map framed on the current itinerary whenever it changes. */
function FitBounds({ positions }: { positions: [number, number][] }) {
  const map = useMap();

  useEffect(() => {
    if (positions.length === 0) return;

    if (positions.length === 1) {
      map.setView(positions[0], 12);
      return;
    }

    map.fitBounds(L.latLngBounds(positions), { padding: [32, 32] });
  }, [map, positions]);

  return null;
}

/**
 * Plots the current itinerary on a map of El Salvador: one numbered marker
 * per stop (numbered and colored by overall sequence/day), and a dashed line
 * connecting them in planned order. The line is a visual aid only — it is
 * not a driving route, distance, or travel-time estimate.
 */
export function ItineraryMap({ stops }: ItineraryMapProps) {
  const mappable = stops.filter(
    ({ destination }) => destination.latitude !== undefined && destination.longitude !== undefined,
  );
  const sorted = [...mappable].sort(
    (a, b) => a.stop.day - b.stop.day || a.stop.order - b.stop.order,
  );
  const positions: [number, number][] = sorted.map(({ destination }) => [
    destination.latitude as number,
    destination.longitude as number,
  ]);

  const hasStops = sorted.length > 0;

  return (
    <div className="relative h-full w-full">
      <MapContainer
        center={hasStops ? positions[0] : EL_SALVADOR_CENTER}
        zoom={DEFAULT_ZOOM}
        scrollWheelZoom={false}
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {hasStops && <FitBounds positions={positions} />}

        {hasStops && positions.length > 1 && (
          <Polyline
            positions={positions}
            pathOptions={{ color: "#1129D3", weight: 3, opacity: 0.6, dashArray: "6 8" }}
          />
        )}

        {sorted.map(({ stop, destination }, index) => (
          <Marker
            key={stop.id}
            position={[destination.latitude as number, destination.longitude as number]}
            icon={createNumberedIcon(index + 1, stop.day)}
          >
            <Popup className="kai-map-popup">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-navy">
                  {index + 1}. {destination.name}
                </p>
                <p className="text-xs font-semibold text-electric">Day {stop.day}</p>
                <p className="text-xs text-navy/60">{destination.location}</p>
                <p className="text-xs text-navy/60">{destination.estimatedVisitDuration}</p>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      {!hasStops && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
          <p className="rounded-xl bg-white/90 px-4 py-2 text-center text-xs font-medium text-navy shadow-sm">
            Generate an itinerary to see it on the map.
          </p>
        </div>
      )}
    </div>
  );
}
