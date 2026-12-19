"use client";

import { useSyncExternalStore } from "react";
import type { DestinationImage, DestinationImageMap } from "./types";

// One shared, lazily-fetched copy of the id -> photograph map for the whole app, so
// every entry point (cards, itinerary rows, map popups) shows the same photo and the
// browser makes a single small request. Refreshed when the tab regains focus.

const EMPTY: DestinationImageMap = {};
let current: DestinationImageMap = EMPTY;
let started = false;
let lastFetch = 0;
const listeners = new Set<() => void>();

async function load() {
  lastFetch = Date.now();
  try {
    const res = await fetch("/api/destination-images");
    if (!res.ok) return;
    current = (await res.json()) as DestinationImageMap;
    listeners.forEach((l) => l());
  } catch {
    // Offline or store down: keep whatever we had; destinations show the fallback.
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!started) {
    started = true;
    void load();
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && Date.now() - lastFetch > 60_000) void load();
    });
  }
  return () => listeners.delete(listener);
}

export function useDestinationImage(destinationId: string | undefined): DestinationImage | undefined {
  const map = useSyncExternalStore(subscribe, () => current, () => EMPTY);
  return destinationId ? map[destinationId] : undefined;
}

/** Non-hook read for imperative code (Leaflet popups). Undefined until the map has loaded. */
export function getDestinationImage(destinationId: string): DestinationImage | undefined {
  return current[destinationId];
}

export function onDestinationImagesChange(listener: () => void): () => void {
  return subscribe(listener);
}
