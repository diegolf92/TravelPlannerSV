"use client";

import { AlertCircle, CalendarDays, ListChecks, MapPin } from "lucide-react";
import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import type { DragEvent } from "react";
import { destinationCatalog } from "@/lib/destination-catalog";
import {
  moveStopToDay,
  moveStopWithinDay,
  reorderStopWithinDay,
} from "@/lib/edit-itinerary";
import {
  generateItinerary,
  getStopDaySpan,
  getUnscheduledDestinations,
} from "@/lib/generate-itinerary";
import { useTravelStore } from "@/stores/travel-store";
import type { Destination, ItineraryStop } from "@/types/travel";
import { ItineraryStopRow } from "./itinerary-stop-row";

// Leaflet touches browser-only APIs on import, so the map is loaded client-side only.
const ItineraryMap = dynamic(
  () => import("./itinerary-map").then((mod) => mod.ItineraryMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center text-xs text-navy/40">
        Loading map…
      </div>
    ),
  },
);

type ResolvedStop = { stop: ItineraryStop; destination: Destination };

function formatDaySpanLabel(startDay: number, endDay: number): string | undefined {
  return endDay > startDay ? `Day ${startDay}–${endDay}` : undefined;
}

export function ItineraryPlanner() {
  const travelerContext = useTravelStore((state) => state.travelerContext);
  const approvedDestinations = useTravelStore((state) => state.approvedDestinations);
  const itineraryStops = useTravelStore((state) => state.itineraryStops);
  const reorderItineraryStops = useTravelStore((state) => state.reorderItineraryStops);
  const removeItineraryStop = useTravelStore((state) => state.removeItineraryStop);

  const [draggedStopId, setDraggedStopId] = useState<string | null>(null);
  const [recentlyMovedId, setRecentlyMovedId] = useState<string | null>(null);
  const highlightTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  function flashHighlight(stopId: string) {
    if (highlightTimeout.current) clearTimeout(highlightTimeout.current);
    setRecentlyMovedId(stopId);
    highlightTimeout.current = setTimeout(() => setRecentlyMovedId(null), 1200);
  }

  function resolveDestination(destinationId: string): Destination | undefined {
    return (
      approvedDestinations.find((d) => d.id === destinationId) ??
      destinationCatalog.find((d) => d.id === destinationId)
    );
  }

  function handleGenerate() {
    reorderItineraryStops(generateItinerary(approvedDestinations, travelerContext));
  }

  function handleMoveWithinDay(stopId: string, direction: "up" | "down") {
    reorderItineraryStops(moveStopWithinDay(itineraryStops, stopId, direction));
    flashHighlight(stopId);
  }

  function handleMoveToDay(stopId: string, targetDay: number) {
    reorderItineraryStops(moveStopToDay(itineraryStops, stopId, targetDay, knownDurationDays));
    flashHighlight(stopId);
  }

  function handleDragStart(stopId: string) {
    setDraggedStopId(stopId);
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
  }

  function handleDrop(targetStopId: string) {
    if (draggedStopId && draggedStopId !== targetStopId) {
      reorderItineraryStops(reorderStopWithinDay(itineraryStops, draggedStopId, targetStopId));
      flashHighlight(draggedStopId);
    }
    setDraggedStopId(null);
  }

  function handleDragEnd() {
    setDraggedStopId(null);
  }

  const resolvedStops: ResolvedStop[] = itineraryStops
    .map((stop) => ({ stop, destination: resolveDestination(stop.destinationId) }))
    .filter((entry): entry is ResolvedStop => Boolean(entry.destination));

  const hasGenerated = itineraryStops.length > 0;
  const unscheduled = hasGenerated
    ? getUnscheduledDestinations(approvedDestinations, itineraryStops)
    : [];

  const knownDurationDays = travelerContext.durationDays > 0 ? travelerContext.durationDays : undefined;
  const maxSpanEndDay = resolvedStops.reduce((max, { stop, destination }) => {
    const { endDay } = getStopDaySpan(stop, destination);
    return Math.max(max, endDay);
  }, 0);
  const totalDaysToShow = knownDurationDays ?? maxSpanEndDay;
  const dayOptions =
    knownDurationDays !== undefined
      ? Array.from({ length: knownDurationDays }, (_, index) => index + 1)
      : Array.from({ length: Math.max(totalDaysToShow, 1) + 2 }, (_, index) => index + 1);

  const days = Array.from({ length: totalDaysToShow }, (_, index) => {
    const day = index + 1;

    const starting = resolvedStops
      .filter(({ stop }) => stop.day === day)
      .sort((a, b) => a.stop.order - b.stop.order);

    const continuing = resolvedStops.filter(({ stop, destination }) => {
      const { startDay, endDay } = getStopDaySpan(stop, destination);
      return startDay < day && day <= endDay;
    });

    return { day, starting, continuing };
  });

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-navy">Your itinerary</h2>
          <p className="text-sm text-navy/50">
            Organizes your approved destinations into trip days.
          </p>
        </div>
        <button
          type="button"
          onClick={handleGenerate}
          disabled={approvedDestinations.length === 0}
          className="flex items-center gap-2 rounded-xl bg-electric px-4 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-30"
        >
          <CalendarDays className="h-4 w-4" strokeWidth={2.25} />
          {hasGenerated ? "Regenerate itinerary" : "Generate itinerary"}
        </button>
      </div>

      {approvedDestinations.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-navy/15 bg-white px-6 py-10 text-center">
          <ListChecks className="h-6 w-6 text-electric" strokeWidth={2} />
          <p className="text-sm font-medium text-navy">
            Approve a few destinations above first.
          </p>
          <p className="max-w-sm text-xs text-navy/50">
            Once you&apos;ve approved some destinations, generate an itinerary to organize them
            into trip days.
          </p>
        </div>
      ) : !hasGenerated ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-navy/15 bg-white px-6 py-10 text-center">
          <CalendarDays className="h-6 w-6 text-electric" strokeWidth={2} />
          <p className="text-sm font-medium text-navy">
            Click &quot;Generate itinerary&quot; to organize your {approvedDestinations.length}{" "}
            approved destination{approvedDestinations.length === 1 ? "" : "s"} into days.
          </p>
        </div>
      ) : (
        <>
          {unscheduled.length > 0 && (
            <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.25} />
              <p>
                {knownDurationDays
                  ? `Your ${knownDurationDays}-day trip couldn't fit everything — `
                  : "These didn't fit — "}
                {unscheduled.map((d) => d.name).join(", ")} stayed on your shortlist but aren&apos;t
                in the itinerary yet.
              </p>
            </div>
          )}

          <div className="space-y-2">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-navy">
              <MapPin className="h-4 w-4 text-electric" strokeWidth={2.25} />
              Itinerary map
            </h3>
            <div className="h-[320px] w-full overflow-hidden rounded-2xl border border-navy/10 sm:h-[380px] lg:h-[440px]">
              <ItineraryMap stops={resolvedStops} />
            </div>
            <p className="text-xs text-navy/40">
              The dashed line shows your itinerary&apos;s planned sequence only — it is not a
              driving route, distance, or travel-time estimate.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {days.map(({ day, starting, continuing }) => (
              <div
                key={day}
                className="flex flex-col gap-3 rounded-2xl border border-navy/10 bg-white p-4"
              >
                <h3 className="text-sm font-semibold text-navy">Day {day}</h3>

                {starting.length === 0 && continuing.length === 0 && (
                  <p className="rounded-xl border border-dashed border-navy/15 p-3 text-xs text-navy/40">
                    No destinations planned for this day yet.
                  </p>
                )}

                {continuing.map(({ stop, destination }) => (
                  <p key={stop.id} className="text-xs italic text-navy/40">
                    Continuing: {destination.name}
                  </p>
                ))}

                {starting.map(({ stop, destination }, index) => {
                  const { startDay, endDay } = getStopDaySpan(stop, destination);
                  return (
                    <ItineraryStopRow
                      key={stop.id}
                      destination={destination}
                      daySpanLabel={formatDaySpanLabel(startDay, endDay)}
                      onRemove={() => removeItineraryStop(stop.id)}
                      canMoveUp={index > 0}
                      canMoveDown={index < starting.length - 1}
                      onMoveUp={() => handleMoveWithinDay(stop.id, "up")}
                      onMoveDown={() => handleMoveWithinDay(stop.id, "down")}
                      currentDay={day}
                      dayOptions={dayOptions}
                      onMoveToDay={(targetDay) => handleMoveToDay(stop.id, targetDay)}
                      isHighlighted={recentlyMovedId === stop.id}
                      isDragging={draggedStopId === stop.id}
                      onDragStart={() => handleDragStart(stop.id)}
                      onDragOver={handleDragOver}
                      onDrop={() => handleDrop(stop.id)}
                      onDragEnd={handleDragEnd}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
