import type { ItineraryStop } from "@/types/travel";

function getDayStops(stops: ItineraryStop[], day: number): ItineraryStop[] {
  return stops.filter((stop) => stop.day === day).sort((a, b) => a.order - b.order);
}

/**
 * Swaps a stop with its immediate neighbor within the same day (the "move
 * up"/"move down" controls). A no-op if the stop is already at that
 * boundary — callers should disable the control in that case, but this is
 * the actual guard against an invalid move.
 */
export function moveStopWithinDay(
  stops: ItineraryStop[],
  stopId: string,
  direction: "up" | "down",
): ItineraryStop[] {
  const stop = stops.find((s) => s.id === stopId);
  if (!stop) return stops;

  const dayStops = getDayStops(stops, stop.day);
  const index = dayStops.findIndex((s) => s.id === stopId);
  const neighborIndex = direction === "up" ? index - 1 : index + 1;

  if (neighborIndex < 0 || neighborIndex >= dayStops.length) return stops;

  const neighbor = dayStops[neighborIndex];

  return stops.map((s) => {
    if (s.id === stop.id) return { ...s, order: neighbor.order };
    if (s.id === neighbor.id) return { ...s, order: stop.order };
    return s;
  });
}

/**
 * Moves a dragged stop to the position of a drop-target stop, within the
 * same day only (drag-and-drop reordering is scoped to one day's list — use
 * moveStopToDay to change which day a stop belongs to). A no-op if either
 * stop is missing or they're on different days.
 */
export function reorderStopWithinDay(
  stops: ItineraryStop[],
  draggedStopId: string,
  targetStopId: string,
): ItineraryStop[] {
  if (draggedStopId === targetStopId) return stops;

  const dragged = stops.find((s) => s.id === draggedStopId);
  const target = stops.find((s) => s.id === targetStopId);
  if (!dragged || !target || dragged.day !== target.day) return stops;

  const dayStops = getDayStops(stops, dragged.day);
  const fromIndex = dayStops.findIndex((s) => s.id === draggedStopId);
  const toIndex = dayStops.findIndex((s) => s.id === targetStopId);
  if (fromIndex === -1 || toIndex === -1) return stops;

  const reordered = [...dayStops];
  const [moved] = reordered.splice(fromIndex, 1);
  reordered.splice(toIndex, 0, moved);

  const newOrderById = new Map(reordered.map((s, index) => [s.id, index]));

  return stops.map((s) =>
    s.day === dragged.day ? { ...s, order: newOrderById.get(s.id) ?? s.order } : s,
  );
}

/** Re-assigns each day's order values to a contiguous 0..n-1 sequence, preserving relative order. */
function renumberOrders(stops: ItineraryStop[]): ItineraryStop[] {
  const byDay = new Map<number, ItineraryStop[]>();
  for (const stop of stops) {
    const group = byDay.get(stop.day) ?? [];
    group.push(stop);
    byDay.set(stop.day, group);
  }

  const renumbered: ItineraryStop[] = [];
  for (const group of byDay.values()) {
    [...group]
      .sort((a, b) => a.order - b.order)
      .forEach((stop, index) => renumbered.push({ ...stop, order: index }));
  }

  return renumbered;
}

/**
 * Moves a stop to a different day, appending it after that day's existing
 * stops, then renumbers the vacated and destination days so `order` stays a
 * clean 0..n-1 sequence on both. Does not attempt to resolve overlaps with a
 * multi-day stop already occupying the target day — the stop's own `day`/
 * `order` fields are the only ones touched, so the existing day-span
 * representation (see getStopDaySpan) keeps working unchanged.
 *
 * No-ops (returns the input unchanged) for an invalid target: below day 1,
 * the same day it's already on, or past a known trip length.
 */
export function moveStopToDay(
  stops: ItineraryStop[],
  stopId: string,
  targetDay: number,
  maxDay?: number,
): ItineraryStop[] {
  const stop = stops.find((s) => s.id === stopId);
  if (!stop) return stops;
  if (targetDay < 1) return stops;
  if (maxDay !== undefined && targetDay > maxDay) return stops;
  if (targetDay === stop.day) return stops;

  const targetDayStops = getDayStops(stops, targetDay);
  const nextOrder =
    targetDayStops.length === 0 ? 0 : targetDayStops[targetDayStops.length - 1].order + 1;

  const moved = stops.map((s) =>
    s.id === stopId ? { ...s, day: targetDay, order: nextOrder } : s,
  );

  return renumberOrders(moved);
}
