"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export type TripMapStop = {
  id: string;
  order: number;
  title: string;
  time: string;
  coordinates: [number, number];
};

type TripMapProps = {
  stops: TripMapStop[];
  selectedStopId?: string;
  onSelectStop?: (stopId: string) => void;
  className?: string;
};

export default function TripMap({
  stops,
  selectedStopId,
  onSelectStop,
  className,
}: TripMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || mapInstanceRef.current) return;

    const initialCenter: [number, number] =
      stops[0]?.coordinates ?? [13.7942, -88.8965];

    const map = L.map(container, {
      center: initialCenter,
      zoom: 10,
      zoomControl: true,
      scrollWheelZoom: false,
    });

    L.tileLayer(
      "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
      {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        maxZoom: 19,
      }
    ).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    layerGroupRef.current = layerGroup;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      layerGroupRef.current = null;
    };
  }, [stops]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    if (stops.length === 0) return;

    const latLngs = stops.map((s) => s.coordinates);

    if (latLngs.length > 1) {
      L.polyline(latLngs, {
        color: "#d2ff43",
        weight: 3,
        opacity: 0.9,
        dashArray: "6 8",
      }).addTo(group);
    }

    stops.forEach((stop) => {
      const isSelected = stop.id === selectedStopId;
      const size = isSelected ? 36 : 28;
      const ringClass = isSelected ? "ring-4 ring-lime/30" : "";

      const icon = L.divIcon({
        className: "kai-leaflet-marker",
        html: `<div style="width:${size}px;height:${size}px;" class="${ringClass} rounded-full bg-[#d2ff43] text-[#162542] font-semibold text-xs flex items-center justify-center border-2 border-[#162542] shadow-md">${stop.order}</div>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      });

      const marker = L.marker(stop.coordinates, { icon })
        .bindTooltip(`${stop.order}. ${stop.title} (${stop.time})`, {
          direction: "top",
          offset: [0, -size / 2],
        })
        .addTo(group);

      marker.on("click", () => {
        onSelectStop?.(stop.id);
      });
    });

    const selectedStop = stops.find((s) => s.id === selectedStopId);
    if (selectedStop) {
      map.panTo(selectedStop.coordinates, { animate: true });
    } else if (latLngs.length === 1) {
      map.setView(latLngs[0], 12, { animate: true });
    } else {
      const bounds = L.latLngBounds(latLngs);
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 13 });
    }
  }, [stops, selectedStopId, onSelectStop]);

  return (
    <div
      ref={mapContainerRef}
      aria-label="Itinerary map for El Salvador"
      className={`w-full h-full min-h-[260px] rounded-[20px] overflow-hidden border border-line bg-navy-950 ${className ?? ""}`}
    />
  );
}
