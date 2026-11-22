import { discoverDestinations, getInterestMatches } from "@/lib/discover-destinations";
import { MAX_STOPS_PER_DAY, generateItinerary } from "@/lib/generate-itinerary";
import { retrieveSuggestions, type PlannerOutcome, type PlannerSnapshot } from "@/lib/planner/apply";
import { kindsForInterests } from "@/lib/discovery/kinds";
import {
  describeMatch,
  hasSearchCriteria,
  passesHardConstraints,
  type CatalogSearchInput,
} from "@/lib/planner/search";
import { newPlacesOnly, setSessionPlacesProvider } from "@/lib/places/registry";
import type { PlannerRequest } from "@/lib/planner/types";
import { useTravelStore } from "@/stores/travel-store";
import type { Destination, TravelerContext } from "@/types/travel";

// Planning operations shared by the chat, suggestions, itinerary and status
// bar. They read the latest store state at call time, so callers don't need
// to thread snapshots through.

/** How many earlier chat messages the AI planner sees. */
const PLANNER_HISTORY_LENGTH = 12;

/** Places that shouldn't be suggested again: already approved or passed on. */
export function getDiscoveryExcludeIds(): string[] {
  const state = useTravelStore.getState();
  return [
    ...state.rejectedDestinationIds,
    ...state.approvedDestinations.map((destination) => destination.id),
  ];
}

/** Reasons for keyword-matched suggestions: honest about which ones don't match. */
export function basicMatchReasons(suggestions: Destination[], interests: string[]): Record<string, string> {
  return Object.fromEntries(
    suggestions.map((d) => {
      const matched = getInterestMatches(d, interests).map((m) => m.interest);
      const reason =
        interests.length === 0
          ? "A varied starting point — tell Kai what you're after"
          : matched.length > 0
            ? `Matches your interest in ${matched.join(", ")}`
            : "Not a direct match for your interests — a general idea";
      return [d.id, reason];
    }),
  );
}

/**
 * Re-runs discovery: the current AI search when there is one, otherwise
 * keyword matching against the traveler's interests (or a varied starter set).
 * Returns how many places were suggested.
 */
export function refreshSuggestions(contextOverride?: TravelerContext): number {
  const state = useTravelStore.getState();
  const context = contextOverride ?? state.travelerContext;

  if (hasSearchCriteria(state.activeSearch)) {
    const { results } = retrieveSuggestions(state.activeSearch, context, getDiscoveryExcludeIds());
    state.showSuggestions(results);
    return results.suggestions.length;
  }

  const suggestions = discoverDestinations(context, getDiscoveryExcludeIds());
  state.showSuggestions({
    suggestions,
    reasons: basicMatchReasons(suggestions, context.interests),
    source: context.interests.length > 0 ? "basic" : "starter",
  });
  return suggestions.length;
}

/** (Re)generates the whole itinerary from the approved destinations. */
export function buildItinerary(): void {
  const state = useTravelStore.getState();
  state.reorderItineraryStops(
    generateItinerary(state.approvedDestinations, state.travelerContext),
  );
}

/**
 * Appends one approved destination to the existing itinerary without
 * regenerating it, so manual edits are kept. It goes on the last day if that
 * day has room, otherwise the next day (never past a known trip length).
 * Returns the day it was placed on.
 */
export function addToItinerary(destination: Destination): number | undefined {
  const state = useTravelStore.getState();
  const stops = state.itineraryStops;
  if (stops.some((stop) => stop.destinationId === destination.id)) return undefined;

  const lastDay = stops.reduce((max, stop) => Math.max(max, stop.day), 0);
  const lastDayCount = stops.filter((stop) => stop.day === lastDay).length;
  const tripLength = state.travelerContext.durationDays > 0 ? state.travelerContext.durationDays : undefined;

  let day = lastDay === 0 ? 1 : lastDayCount < MAX_STOPS_PER_DAY ? lastDay : lastDay + 1;
  if (tripLength !== undefined && day > tripLength) day = tripLength;

  const order = stops
    .filter((stop) => stop.day === day)
    .reduce((max, stop) => Math.max(max, stop.order + 1), 0);

  state.addItineraryStop({
    id: `stop-${destination.id}`,
    destinationId: destination.id,
    day,
    order,
    status: "planned",
  });

  return day;
}

// ── AI planner ─────────────────────────────────────────────────────────────

/** The current planning state, as the AI planner's pure functions consume it. */
export function getPlannerSnapshot(): PlannerSnapshot {
  const state = useTravelStore.getState();
  return {
    travelerContext: state.travelerContext,
    activeSearch: state.activeSearch,
    suggestions: state.suggestedDestinations,
    suggestionReasons: state.suggestionReasons,
    approvedDestinations: state.approvedDestinations,
    rejectedIds: state.rejectedDestinationIds,
    itineraryStops: state.itineraryStops,
  };
}

/**
 * The request body for /api/planner: the new message, recent conversation
 * (excluding the message itself) and the current plan.
 */
export function buildPlannerRequest(message: string): PlannerRequest {
  const state = useTravelStore.getState();
  const ctx = state.travelerContext;
  const earlier = state.conversationMessages.filter((m) => m.role !== "system");
  // The traveler's message was just added to the conversation; send it separately.
  const history = earlier[earlier.length - 1]?.content === message ? earlier.slice(0, -1) : earlier;

  return {
    message,
    history: history
      .slice(-PLANNER_HISTORY_LENGTH)
      .map((m) => ({ role: m.role as "user" | "assistant", content: m.content })),
    travelerContext: {
      startingLocation: ctx.startingLocation,
      durationDays: ctx.durationDays,
      budgetUsd: ctx.budget?.amount,
      travelDates: ctx.travelDates ? { start: ctx.travelDates.startDate, end: ctx.travelDates.endDate } : undefined,
      travelersCount: ctx.travelersCount,
      interests: ctx.interests,
      avoidInterests: ctx.avoidInterests ?? [],
    },
    activeSearch: state.activeSearch,
    currentSuggestionIds: state.suggestedDestinations.map((d) => d.id),
    approvedIds: state.approvedDestinations.map((d) => d.id),
    rejectedIds: state.rejectedDestinationIds,
    itinerary: state.itineraryStops.map((s) => ({ destinationId: s.destinationId, day: s.day })),
  };
}

// ── Live discovery (Phase 2) ───────────────────────────────────────────────

// Places discovered live this session are searchable like any other place.
setSessionPlacesProvider(() => useTravelStore.getState().discoveredPlaces);

/** Below this many results for an AI search, KAI looks beyond its own places. */
export const LIVE_DISCOVERY_THRESHOLD = 4;
const MAX_SUGGESTIONS = 6;

/** True when the current AI search came back thin and can be extended with real places. */
export function shouldDiscoverMore(): boolean {
  const state = useTravelStore.getState();
  const search = state.activeSearch;
  return Boolean(
    state.suggestionSource === "ai" &&
      search &&
      state.suggestedDestinations.length < LIVE_DISCOVERY_THRESHOLD &&
      kindsForInterests(search.interests).length > 0,
  );
}

/**
 * Searches OpenStreetMap/Wikidata (through /api/discover) for verified places
 * matching the current search, adds the new ones to the session and the
 * suggestions, and returns a note for the chat. Never throws.
 */
export async function discoverMoreIfThin(fetchImpl: typeof fetch = fetch): Promise<string | null> {
  if (!shouldDiscoverMore()) return null;
  const state = useTravelStore.getState();
  const search = state.activeSearch!;

  let places: Destination[];
  try {
    const res = await fetchImpl("/api/discover", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        interests: search.interests,
        areas: search.areas,
        nearDestinationId: search.nearDestinationId,
      }),
    });
    const body = (await res.json().catch(() => null)) as { places?: Destination[] } | null;
    if (!res.ok || !Array.isArray(body?.places)) {
      return "I tried to look beyond Kai's catalog (OpenStreetMap and Wikidata), but those sources aren't reachable right now.";
    }
    places = body.places.filter((p) => p && typeof p.id === "string" && p.provenance === "discovered" && p.source);
  } catch {
    return "I tried to look beyond Kai's catalog (OpenStreetMap and Wikidata), but those sources aren't reachable right now.";
  }

  const fresh = useTravelStore.getState();
  const input: CatalogSearchInput = {
    search,
    travelerContext: fresh.travelerContext,
    excludeIds: getDiscoveryExcludeIds(),
  };
  const shownIds = new Set(fresh.suggestedDestinations.map((d) => d.id));
  const usable = newPlacesOnly(places).filter((p) => !shownIds.has(p.id) && passesHardConstraints(p, input));
  if (usable.length === 0) {
    return "I also searched OpenStreetMap and Wikidata, but found no further verified places for that.";
  }

  fresh.addDiscoveredPlaces(usable);
  const added = usable.slice(0, MAX_SUGGESTIONS - fresh.suggestedDestinations.length);
  fresh.showSuggestions({
    suggestions: [...fresh.suggestedDestinations, ...added],
    reasons: {
      ...fresh.suggestionReasons,
      ...Object.fromEntries(added.map((p) => [p.id, describeMatch(p, input)])),
    },
    source: "ai",
  });
  const n = added.length;
  return `I also looked beyond Kai's catalog and added ${n} verified ${n === 1 ? "place" : "places"} from OpenStreetMap/Wikidata (marked “Discovered”).`;
}

/** Commits an AI planner outcome through the existing store actions. */
export function commitPlannerOutcome(outcome: PlannerOutcome): void {
  const state = useTravelStore.getState();
  state.updateTravelerContext(outcome.travelerContext);
  state.setActiveSearch(outcome.activeSearch);
  if (outcome.results) state.showSuggestions(outcome.results);
  outcome.approve.forEach((destination) => state.approveDestination(destination));
  for (const op of outcome.itineraryOps) {
    if (op.type === "build") buildItinerary();
    else if (op.type === "add") addToItinerary(op.destination);
    else useTravelStore.getState().removeItineraryStop(op.stopId);
  }
}
