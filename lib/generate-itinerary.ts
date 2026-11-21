import type { Destination, ItineraryStop, TravelerContext } from "@/types/travel";

// A day is considered "full" once its destinations' combined estimatedVisitDays
// reaches this, or once it holds this many stops — whichever comes first. This
// is what keeps multiple demanding destinations from piling onto one day.
export const MAX_DAY_LOAD = 1;
export const MAX_STOPS_PER_DAY = 2;

/**
 * Groups destinations by their listed location/region, preserving the order
 * each region was first encountered. This is the "coherence" heuristic: we
 * don't have real travel times or coordinates for every destination, so
 * instead of inventing routes, we simply keep same-region destinations
 * adjacent rather than scheduling them in arbitrary approval order.
 */
function dedupeById(destinations: Destination[]): Destination[] {
  const seenIds = new Set<string>();
  const unique: Destination[] = [];

  for (const destination of destinations) {
    if (seenIds.has(destination.id)) continue;
    seenIds.add(destination.id);
    unique.push(destination);
  }

  return unique;
}

function groupByLocation(destinations: Destination[]): Destination[] {
  const regionOrder: string[] = [];
  const regions = new Map<string, Destination[]>();

  for (const destination of destinations) {
    if (!regions.has(destination.location)) {
      regions.set(destination.location, []);
      regionOrder.push(destination.location);
    }
    regions.get(destination.location)!.push(destination);
  }

  return regionOrder.flatMap((location) => regions.get(location) ?? []);
}

/**
 * Deterministically assigns approved destinations to trip days.
 *
 * Algorithm (simple greedy bin-packing, no AI/external data):
 * 1. Group approved destinations by region so nearby stops land together.
 * 2. Walk the list, filling one day at a time: a destination needing more
 *    than a day (e.g. "1-2 days") gets its own exclusive day(s); otherwise
 *    destinations are packed onto the current day until its load/count caps
 *    are hit, then a new day starts.
 * 3. If a trip duration is known and a destination would start past the last
 *    day, generation stops there — remaining approved destinations are left
 *    unscheduled rather than overflowing the trip. Callers can detect these
 *    by comparing approvedDestinations against the returned stops.
 * 4. If no trip duration is known, as many days as needed are used — no
 *    artificial cap, no invented itinerary padding.
 *
 * No opening hours, reservations, or travel times are invented — only a day
 * number and a position within that day.
 */
export function generateItinerary(
  approvedDestinations: Destination[],
  context: TravelerContext,
): ItineraryStop[] {
  const dayLimit = context.durationDays > 0 ? context.durationDays : undefined;
  const ordered = groupByLocation(dedupeById(approvedDestinations));

  const stops: ItineraryStop[] = [];
  let currentDay = 1;
  let dayLoad = 0;
  let dayStopCount = 0;

  for (const destination of ordered) {
    const load = destination.estimatedVisitDays;
    const isMultiDay = load > MAX_DAY_LOAD;

    if (isMultiDay) {
      if (dayLoad > 0) {
        currentDay += 1;
        dayLoad = 0;
        dayStopCount = 0;
      }
    } else if (dayLoad + load > MAX_DAY_LOAD || dayStopCount >= MAX_STOPS_PER_DAY) {
      currentDay += 1;
      dayLoad = 0;
      dayStopCount = 0;
    }

    const lastDayNeeded = currentDay + (isMultiDay ? Math.ceil(load) - 1 : 0);
    if (dayLimit !== undefined && lastDayNeeded > dayLimit) {
      break;
    }

    stops.push({
      id: `stop-${destination.id}`,
      destinationId: destination.id,
      day: currentDay,
      order: dayStopCount,
      status: "planned",
    });

    dayStopCount += 1;
    dayLoad += load;

    if (isMultiDay) {
      currentDay += Math.ceil(load);
      dayLoad = 0;
      dayStopCount = 0;
    }
  }

  return stops;
}

/** Approved destinations that the last generation run couldn't fit into the trip. */
export function getUnscheduledDestinations(
  approvedDestinations: Destination[],
  stops: ItineraryStop[],
): Destination[] {
  const scheduledIds = new Set(stops.map((stop) => stop.destinationId));
  return approvedDestinations.filter((destination) => !scheduledIds.has(destination.id));
}

/**
 * The inclusive range of days a stop occupies, derived from its destination's
 * estimatedVisitDays (ItineraryStop only records a single start day). Lets
 * the UI recognize days "used" by a multi-day stop instead of misreporting
 * them as unplanned.
 */
export function getStopDaySpan(
  stop: ItineraryStop,
  destination: Destination,
): { startDay: number; endDay: number } {
  return { startDay: stop.day, endDay: stop.day + Math.ceil(destination.estimatedVisitDays) - 1 };
}
