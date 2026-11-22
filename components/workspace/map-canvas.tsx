"use client";

import { useMemo } from "react";
import dynamic from "next/dynamic";
import type { PerspectiveMapPreview } from "@/components/itinerary/itinerary-map";
import { departmentCapital } from "@/lib/discovery/geo";
import type { MapInsets } from "@/lib/map-insets";
import { findPlace } from "@/lib/places/registry";
import { resolveItineraryStops } from "@/lib/resolve-itinerary-stops";
import { useKaiStore } from "@/lib/store";
import { useTravelStore } from "@/stores/travel-store";
import { usePlanningState } from "./use-planning";

// Leaflet touches browser-only APIs on import, so the map is loaded client-side only.
const ItineraryMap = dynamic(
  () => import("@/components/itinerary/itinerary-map").then((mod) => mod.ItineraryMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-navy-800 text-xs text-muted">
        Loading El Salvador map…
      </div>
    ),
  },
);

/**
 * The MAP module and the base of the workspace: every suggested, approved and
 * planned place, in sync with the panels floating above it.
 */
export function MapCanvas({ insets }: { insets: MapInsets }) {
  const approvedDestinations = useTravelStore((s) => s.approvedDestinations);
  const itineraryStops = useTravelStore((s) => s.itineraryStops);
  const focusedDestinationId = useKaiStore((s) => s.focusedDestinationId);
  const focusRequest = useKaiStore((s) => s.focusRequest);
  const fitRequest = useKaiStore((s) => s.fitRequest);
  const focusDestination = useKaiStore((s) => s.focusDestination);
  const preview = useKaiStore((s) => s.perspectivePreview);
  const perspectivesOpen = useKaiStore((s) => s.openPanels.includes("perspectives") || s.mobilePanel === "perspectives");
  const { pendingSuggestions, readyToSchedule, counts } = usePlanningState();

  // The Local Perspectives place stays pinned while its panel is open, or while
  // the traveler is looking at it on the map (small screens close the sheet to show it).
  const showPreview = Boolean(preview && (perspectivesOpen || focusedDestinationId === preview.destinationId));
  const perspective = useMemo<PerspectiveMapPreview | null>(() => {
    if (!showPreview || !preview) return null;
    const destination = findPlace(preview.destinationId);
    if (!destination) return null;
    const capital = departmentCapital(preview.personaDepartment);
    return {
      destination,
      personaDepartment: capital ? { name: preview.personaDepartment, ...capital } : undefined,
    };
  }, [showPreview, preview]);

  // Stable while the plan is unchanged, so the map only rebuilds markers when it must.
  const stops = useMemo(
    () => resolveItineraryStops(itineraryStops, approvedDestinations),
    [itineraryStops, approvedDestinations],
  );

  return (
    <div className="absolute inset-0">
      <ItineraryMap
        stops={stops}
        readyToSchedule={readyToSchedule}
        suggested={pendingSuggestions}
        focusedDestinationId={focusedDestinationId}
        focusRequest={focusRequest}
        fitRequest={fitRequest}
        onSelectDestination={focusDestination}
        insets={insets}
        perspective={perspective}
      />

      <div
        aria-label="Map legend"
        className="pointer-events-none absolute z-10 flex max-w-[calc(100%-6rem)] flex-col gap-1 rounded-[14px] border border-line bg-navy/90 px-3 py-2 backdrop-blur shadow-lg transition-[top,left] duration-200"
        style={{ top: insets.top + 12, left: insets.left + 12 }}
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-1.5 text-xs text-steel">
            <span className="size-3.5 rounded-full bg-blue border-2 border-white" />
            Planned
          </span>
          <span className="inline-flex items-center gap-1.5 text-xs text-steel">
            <span className="size-3 rounded-full bg-navy border-[3px] border-lime" />
            Approved
          </span>
          <span className="inline-flex items-center gap-1.5 text-xs text-steel">
            <span className="size-3 rounded-full bg-white border-[3px] border-blue" />
            Suggested
          </span>
          {perspective && (
            <span className="inline-flex items-center gap-1.5 text-xs text-steel">
              <span className="size-3.5 rounded-[4px] bg-lime border-2 border-navy" />
              Perspective
            </span>
          )}
        </div>
        {counts.planned > 1 && (
          <p className="text-[11px] leading-4 text-muted">Dashed line = planned order, not a driving route.</p>
        )}
      </div>
    </div>
  );
}
