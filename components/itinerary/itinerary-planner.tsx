"use client";

import Link from "next/link";
import { ArrowRight, CalendarDays, CalendarPlus, Clock, MapPin, RefreshCw, X } from "lucide-react";
import { useRef, useState } from "react";
import type { DragEvent } from "react";
import { moveStopToDay, moveStopWithinDay, reorderStopWithinDay } from "@/lib/edit-itinerary";
import { getStopDaySpan } from "@/lib/generate-itinerary";
import { SAMPLE_ITINERARY_HREF } from "@/lib/nav-items";
import { resolveItineraryStops } from "@/lib/resolve-itinerary-stops";
import { useKaiStore } from "@/lib/store";
import { ModuleIntro } from "@/components/workspace/module-header";
import { useFocusOnMap, usePlanningState } from "@/components/workspace/use-planning";
import { addToItinerary, buildItinerary } from "@/stores/planning-actions";
import { useTravelStore } from "@/stores/travel-store";
import type { Destination } from "@/types/travel";
import { ItineraryStopRow } from "./itinerary-stop-row";

function formatDaySpanLabel(startDay: number, endDay: number): string | undefined {
  return endDay > startDay ? `Day ${startDay}–${endDay}` : undefined;
}

/**
 * The ITINERARY module: approved places waiting to be scheduled, and the
 * editable day-by-day plan (reorder within a day, drag, move between days,
 * remove). Removing a stop sends it back to "ready to schedule".
 */
export function ItineraryPlanner() {
  const travelerContext = useTravelStore((state) => state.travelerContext);
  const approvedDestinations = useTravelStore((state) => state.approvedDestinations);
  const itineraryStops = useTravelStore((state) => state.itineraryStops);
  const reorderItineraryStops = useTravelStore((state) => state.reorderItineraryStops);
  const removeItineraryStop = useTravelStore((state) => state.removeItineraryStop);
  const removeApprovedDestination = useTravelStore((state) => state.removeApprovedDestination);
  const focusedDestinationId = useKaiStore((s) => s.focusedDestinationId);
  const showToast = useKaiStore((s) => s.showToast);
  const showOnMap = useFocusOnMap();
  const { readyToSchedule } = usePlanningState();

  const [draggedStopId, setDraggedStopId] = useState<string | null>(null);
  const [recentlyMovedId, setRecentlyMovedId] = useState<string | null>(null);
  const [confirmingRebuild, setConfirmingRebuild] = useState(false);
  const highlightTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const knownDurationDays =
    travelerContext.durationDays > 0 ? travelerContext.durationDays : undefined;

  function flashHighlight(stopId: string) {
    if (highlightTimeout.current) clearTimeout(highlightTimeout.current);
    setRecentlyMovedId(stopId);
    highlightTimeout.current = setTimeout(() => setRecentlyMovedId(null), 1200);
  }

  function handleBuild() {
    buildItinerary();
    setConfirmingRebuild(false);
  }

  function handleAddToItinerary(destination: Destination) {
    const day = addToItinerary(destination);
    if (day !== undefined) {
      flashHighlight(`stop-${destination.id}`);
      showToast(`Added ${destination.name} to day ${day}`);
    }
  }

  function handleMoveWithinDay(stopId: string, direction: "up" | "down") {
    reorderItineraryStops(moveStopWithinDay(itineraryStops, stopId, direction));
    flashHighlight(stopId);
  }

  function handleMoveToDay(stopId: string, targetDay: number) {
    reorderItineraryStops(moveStopToDay(itineraryStops, stopId, targetDay, knownDurationDays));
    flashHighlight(stopId);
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

  const resolvedStops = resolveItineraryStops(itineraryStops, approvedDestinations);
  const hasGenerated = itineraryStops.length > 0;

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
    <div className="flex flex-col gap-4">
      <ModuleIntro
        description={
          hasGenerated
            ? `${totalDaysToShow}-day plan. Drag or use the arrows to reorder, pick a day to move a stop, or remove it.`
            : "Approved places are organized into light, regional days — no invented times or bookings."
        }
        action={
          hasGenerated && approvedDestinations.length > 0 ? (
            confirmingRebuild ? (
              <div className="flex items-center gap-2">
                <span className="text-xs text-steel">Replace your manual changes?</span>
                <button
                  type="button"
                  onClick={handleBuild}
                  className="rounded-full bg-lime h-9 px-3.5 text-xs font-semibold text-navy hover:bg-lime-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
                >
                  Rebuild
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingRebuild(false)}
                  className="rounded-full border border-line h-9 px-3.5 text-xs font-semibold text-pale hover:bg-navy-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingRebuild(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-line h-9 px-3.5 text-xs font-semibold text-pale hover:bg-navy-700 active:scale-[0.97] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
              >
                <RefreshCw className="size-3.5 text-lime" strokeWidth={2.25} />
                Rebuild from approved
              </button>
            )
          ) : null
        }
      />

      {readyToSchedule.length > 0 && (
        <div className="rounded-[20px] border border-lime/40 bg-lime/[0.06] p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-lime">
              Ready to schedule · {readyToSchedule.length}
            </p>
            {!hasGenerated && (
              <p className="text-xs text-muted">Approved, not on a day yet</p>
            )}
          </div>

          <ul className="flex flex-col gap-2">
            {readyToSchedule.map((destination) => (
              <li
                key={destination.id}
                className={`flex items-center gap-3 rounded-[14px] border bg-navy-800 px-3 py-2.5 ${
                  focusedDestinationId === destination.id ? "border-lime/70" : "border-line"
                }`}
              >
                <button
                  type="button"
                  onClick={() => showOnMap(destination.id)}
                  aria-label={`Show ${destination.name} on the map`}
                  title="Show on map"
                  className="size-8 rounded-full grid place-items-center text-lime hover:bg-navy-700 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
                >
                  <MapPin className="size-4" strokeWidth={2} />
                </button>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-pale">{destination.name}</p>
                  <p className="flex items-center gap-1 text-xs text-muted">
                    {destination.location}
                    <span aria-hidden="true">·</span>
                    <Clock className="size-3" strokeWidth={2.25} />
                    {destination.estimatedVisitDuration}
                  </p>
                </div>
                {hasGenerated && (
                  <button
                    type="button"
                    onClick={() => handleAddToItinerary(destination)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-lime h-8 px-3 text-xs font-semibold text-navy hover:bg-lime-hover shrink-0 active:scale-[0.97] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
                  >
                    <CalendarPlus className="size-3.5" strokeWidth={2.25} />
                    Add
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => removeApprovedDestination(destination.id)}
                  aria-label={`Remove ${destination.name} from your approved places`}
                  title="Remove from approved"
                  className="size-8 rounded-full grid place-items-center text-muted hover:bg-navy-700 hover:text-danger shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
                >
                  <X className="size-4" strokeWidth={2.25} />
                </button>
              </li>
            ))}
          </ul>

          {!hasGenerated && (
            <button
              type="button"
              onClick={handleBuild}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-lime h-11 px-5 text-sm font-semibold text-navy hover:bg-lime-hover active:scale-[0.97] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
            >
              <CalendarDays className="size-4" strokeWidth={2.25} />
              Build my itinerary
            </button>
          )}
          {hasGenerated && knownDurationDays !== undefined && (
            <p className="text-xs text-muted">
              Your trip is {knownDurationDays} days — places that don&apos;t fit go on the last day,
              where you can move or remove stops.
            </p>
          )}
        </div>
      )}

      {!hasGenerated && readyToSchedule.length === 0 && (
        <div className="flex flex-col items-center gap-2 rounded-[20px] border border-dashed border-line bg-navy-800/50 px-6 py-8 text-center">
          <CalendarDays className="size-6 text-lime" strokeWidth={2} />
          <p className="text-sm font-medium text-pale">Nothing planned yet.</p>
          <p className="max-w-sm text-xs leading-5 text-steel">
            Approve suggestions and they&apos;ll land here, ready to be organized into days.
          </p>
          <Link
            href={SAMPLE_ITINERARY_HREF}
            className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-soft hover:underline rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
          >
            See what a finished plan looks like
            <ArrowRight className="size-3.5" strokeWidth={2.25} />
          </Link>
        </div>
      )}

      {hasGenerated && (
        <ol className="grid grid-cols-1 gap-3 @2xl:grid-cols-2">
          {days.map(({ day, starting, continuing }) => (
            <li
              key={day}
              className="flex flex-col gap-2.5 rounded-[20px] border border-line bg-navy-800 p-4"
            >
              <h3 className="flex items-center justify-between font-display text-[15px] font-semibold text-pale">
                <span>Day {day}</span>
                {starting.length > 0 && (
                  <span className="text-xs font-medium text-muted font-sans">
                    {starting.length} {starting.length === 1 ? "stop" : "stops"}
                  </span>
                )}
              </h3>

              {starting.length === 0 && continuing.length === 0 && (
                <p className="rounded-[14px] border border-dashed border-line p-3 text-xs text-muted">
                  Open day — move a stop here or keep it free.
                </p>
              )}

              {continuing.map(({ stop, destination }) => (
                <p key={stop.id} className="text-xs italic text-muted">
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
                    onShowOnMap={() => showOnMap(destination.id)}
                    isFocused={focusedDestinationId === destination.id}
                    isHighlighted={recentlyMovedId === stop.id}
                    isDragging={draggedStopId === stop.id}
                    onDragStart={() => setDraggedStopId(stop.id)}
                    onDragOver={handleDragOver}
                    onDrop={() => handleDrop(stop.id)}
                    onDragEnd={() => setDraggedStopId(null)}
                  />
                );
              })}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
