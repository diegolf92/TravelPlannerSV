import { findPlace } from "@/lib/places/registry";
import type { Destination, ItineraryStop } from "@/types/travel";

export type ResolvedStop = { stop: ItineraryStop; destination: Destination };

/**
 * Pairs each itinerary stop with its destination — from the approved list
 * first, falling back to the catalog (a stop can outlive its approval).
 * Stops whose destination can't be found are dropped.
 */
export function resolveItineraryStops(
  itineraryStops: ItineraryStop[],
  approvedDestinations: Destination[],
): ResolvedStop[] {
  return itineraryStops
    .map((stop) => ({
      stop,
      destination:
        approvedDestinations.find((d) => d.id === stop.destinationId) ??
        findPlace(stop.destinationId),
    }))
    .filter((entry): entry is ResolvedStop => Boolean(entry.destination));
}
