"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { destroyLeafletMap } from "@/lib/destroy-leaflet-map";
import { BASEMAP } from "@/lib/map-tiles";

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

  // Created and destroyed in one effect with no dependencies: one Leaflet map
  // per mount (or per show, when Next.js's <Activity> hides and re-shows this
  // route, or Strict Mode re-runs effects). The effect below re-adds markers
  // and sets the view afterwards, so the initial center here is just a default.
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;

    const map = L.map(container, {
      center: [13.7942, -88.8965],
      zoom: 10,
      zoomControl: true,
      scrollWheelZoom: false,
    });

    map.setMaxZoom(BASEMAP.maxZoom);
    BASEMAP.layers.forEach((layer, index) => {
      L.tileLayer(layer.url, {
        // Attribution once, on the base layer.
        attribution: index === 0 ? BASEMAP.attributionHtml : undefined,
        maxNativeZoom: layer.maxNativeZoom,
        maxZoom: BASEMAP.maxZoom,
        referrerPolicy: BASEMAP.referrerPolicy,
      }).addTo(map);
    });

    const layerGroup = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    layerGroupRef.current = layerGroup;

    return () => {
      destroyLeafletMap(map);
      if (mapInstanceRef.current === map) {
        mapInstanceRef.current = null;
        layerGroupRef.current = null;
      }
    };
  }, []);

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
