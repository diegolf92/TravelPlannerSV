import { discoverDestinations, getInterestMatches } from "@/lib/discover-destinations";
import type { PerspectiveFilter } from "@/lib/reviews/select";
import type { Destination, ItineraryStop, TravelerContext } from "@/types/travel";
import {
  describeMatch,
  findDestination,
  constraintViolation,
  hasSearchCriteria,
  passesHardConstraints,
  priceLevelOf,
  searchCatalog,
  type CatalogSearchInput,
} from "./search";
import {
  inArea,
  EMPTY_SEARCH,
  type DiscoverySearch,
  type Interest,
  type PlannerResponse,
  type PlannerSearchUpdate,
  type SuggestionSource,
} from "./types";

const MAX_RESULTS = 6;

/** The planning state a message is applied to (read from the stores). */
export type PlannerSnapshot = {
  travelerContext: TravelerContext;
  activeSearch: DiscoverySearch | null;
  suggestions: Destination[];
  suggestionReasons: Record<string, string>;
  approvedDestinations: Destination[];
  rejectedIds: string[];
  itineraryStops: ItineraryStop[];
};

export type ItineraryOperation =
  | { type: "build" }
  | { type: "add"; destination: Destination }
  | { type: "remove"; stopId: string };

export type DiscoveryResults = {
  suggestions: Destination[];
  reasons: Record<string, string>;
  source: SuggestionSource;
};

/** A catalog place the planner picked that was left out, and why. */
export type RejectedPick = { destination: Destination; why: string };

export type PlannerOutcome = {
  travelerContext: TravelerContext;
  activeSearch: DiscoverySearch | null;
  /** New suggestions, or null to leave the current ones on screen. */
  results: DiscoveryResults | null;
  /** Destinations to mark as approved (e.g. "add X to my trip"). */
  approve: Destination[];
  itineraryOps: ItineraryOperation[];
  reply: string;
  /** Planner picks rejected because they broke a constraint (excluded, wrong area, …). */
  rejectedPickIds: string[];
  /** Local Perspectives view to offer the traveler, or null. */
  perspectives: PerspectiveFilter | null;
};

const union = <T>(a: T[], b: T[]) => Array.from(new Set([...a, ...b]));
const without = <T>(a: T[], b: T[]) => a.filter((x) => !b.includes(x));

function applyContext(context: TravelerContext, response: PlannerResponse): TravelerContext {
  const update = response.context;
  const next: TravelerContext = { ...context };

  if (update.startingLocation !== undefined) next.startingLocation = update.startingLocation ?? "";
  if (update.durationDays !== undefined) next.durationDays = update.durationDays ?? 0;
  if (update.travelersCount !== undefined) next.travelersCount = update.travelersCount ?? 1;
  if (update.budgetUsd !== undefined) {
    next.budget = update.budgetUsd === null ? undefined : { amount: update.budgetUsd, currency: "USD" };
  }
  if (update.travelDates !== undefined) {
    next.travelDates =
      update.travelDates === null
        ? undefined
        : { startDate: update.travelDates.start, endDate: update.travelDates.end };
  }

  const { addInterests, removeInterests, avoid, unavoid } = response.preferences;
  // Avoiding something removes it from the interests, and asking for it again un-avoids it.
  const avoidList = without(union(context.avoidInterests ?? [], avoid), [...unavoid, ...addInterests]);
  next.interests = without(union(context.interests, addInterests), [...removeInterests, ...avoidList]);
  next.avoidInterests = avoidList;
  return next;
}

function summarize(search: DiscoverySearch): string {
  const parts: string[] = [];
  if (search.interests.length > 0) parts.push(search.interests.join(" & "));
  else parts.push("places");
  if (search.vibe) parts.unshift(search.vibe);
  if (search.areas.length > 0) parts.push(search.areas.map(inArea).join(" or "));
  const near = findDestination(search.nearDestinationId);
  if (near) parts.push(`near ${near.name}`);
  if (search.maxPriceLevel) parts.push(`at ${search.maxPriceLevel} estimated cost`);
  const text = parts.join(" ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function applySearch(current: DiscoverySearch | null, update: PlannerSearchUpdate): DiscoverySearch | null {
  if (update.mode === "keep") return current;

  const base = update.mode === "new" ? EMPTY_SEARCH : (current ?? EMPTY_SEARCH);
  const refine = update.mode === "refine";
  const excludeInterests = refine ? union(base.excludeInterests, update.excludeInterests) : update.excludeInterests;
  const next: DiscoverySearch = {
    interests: without(refine ? union(base.interests, update.interests) : update.interests, excludeInterests) as Interest[],
    excludeInterests,
    excludeDestinationIds: refine
      ? union(base.excludeDestinationIds, update.excludeDestinationIds)
      : update.excludeDestinationIds,
    areas: update.areas.length > 0 ? update.areas : refine ? base.areas : [],
    nearDestinationId: refine ? base.nearDestinationId : undefined,
    vibe: refine ? base.vibe : undefined,
    maxPriceLevel: refine ? base.maxPriceLevel : undefined,
    summary: "",
  };
  // undefined = unchanged, null = cleared, otherwise set.
  if (update.nearDestinationId !== undefined) next.nearDestinationId = update.nearDestinationId ?? undefined;
  if (update.vibe !== undefined) next.vibe = update.vibe ?? undefined;
  if (update.maxPriceLevel !== undefined) next.maxPriceLevel = update.maxPriceLevel ?? undefined;
  next.summary = update.summary ?? summarize(next);
  return next;
}

const PRICE_CLAIM = /\b(?:price[sd]?|cost(?:s|ly)?|cheap(?:er|est)?|expensive|affordable|budget|inexpensive|pricey)\b|\$\s?\d/i;

/**
 * The model's reason for a pick, unless it states something the catalog
 * can't back up — currently a cost claim for a place with no price estimate —
 * in which case a reason built from catalog data is used instead.
 */
function trustworthyReason(destination: Destination, reason: string, input: CatalogSearchInput): string {
  if (!reason) return describeMatch(destination, input);
  if (!priceLevelOf(destination) && PRICE_CLAIM.test(reason)) return describeMatch(destination, input);
  return reason;
}

function excludedIds(snapshot: PlannerSnapshot): string[] {
  return [...snapshot.approvedDestinations.map((d) => d.id), ...snapshot.rejectedIds];
}

/**
 * Retrieves the suggestions for a search. The planner's picks are used when
 * any survive the hard constraints (they carry the model's own reasons);
 * otherwise the catalog is searched with the interpreted intent. With no
 * specific criteria at all, a varied starter set is returned — labelled as
 * such, never as matches.
 */
export function retrieveSuggestions(
  search: DiscoverySearch | null,
  context: TravelerContext,
  excludeIds: string[],
  picks: PlannerResponse["picks"] = [],
): { results: DiscoveryResults; rejectedPickIds: string[]; rejectedPicks: RejectedPick[] } {
  const input: CatalogSearchInput = { search: search ?? EMPTY_SEARCH, travelerContext: context, excludeIds };
  const rejectedPickIds: string[] = [];
  const rejectedPicks: RejectedPick[] = [];

  const requested = input.search.interests;
  const validPicks = picks.flatMap((pick) => {
    const destination = findDestination(pick.id);
    if (!destination) {
      rejectedPickIds.push(pick.id);
      return [];
    }
    // A pick must respect every constraint and, when specific kinds of places
    // were requested, actually be one of them — so a model padding its list
    // can't present an unrelated place as a relevant choice.
    const violation =
      constraintViolation(destination, input) ??
      (requested.length > 0 && getInterestMatches(destination, requested).length === 0
        ? "not one of the kinds of places you asked for"
        : undefined);
    if (violation) {
      rejectedPickIds.push(pick.id);
      rejectedPicks.push({ destination, why: violation });
      return [];
    }
    return [{ destination, reason: trustworthyReason(destination, pick.reason, input) }];
  });

  if (validPicks.length > 0 || hasSearchCriteria(search)) {
    // The model's picks (curated places it judged best) first, then the
    // best verified matches from everything KAI knows, without repeats.
    const chosen = validPicks.slice(0, MAX_RESULTS);
    const pickedIds = new Set(chosen.map((p) => p.destination.id));
    const matches = hasSearchCriteria(search)
      ? searchCatalog({ ...input, limit: MAX_RESULTS + chosen.length }).filter((m) => !pickedIds.has(m.destination.id))
      : [];
    const combined = [
      ...chosen.map((p) => ({ destination: p.destination, reason: p.reason })),
      ...matches.map((m) => ({ destination: m.destination, reason: m.reason })),
    ].slice(0, MAX_RESULTS);
    return {
      results: {
        suggestions: combined.map((c) => c.destination),
        reasons: Object.fromEntries(combined.map((c) => [c.destination.id, c.reason])),
        source: "ai",
      },
      rejectedPickIds,
      rejectedPicks,
    };
  }

  const starter = discoverDestinations({ ...context, interests: [] }, excludeIds).filter((d) =>
    passesHardConstraints(d, input),
  );
  return {
    results: {
      suggestions: starter,
      reasons: Object.fromEntries(starter.map((d) => [d.id, "A varied starting point — tell Kai what you're after"])),
      source: "starter",
    },
    rejectedPickIds,
    rejectedPicks,
  };
}

function describeResults(results: DiscoveryResults | null, search: DiscoverySearch | null): string {
  if (!results) return "";
  const what = search?.summary ? `“${search.summary}”` : "your request";
  if (results.source === "starter") return `Showing ${results.suggestions.length} varied ideas to start with.`;
  if (results.suggestions.length === 0) return `Nothing in Kai's catalog matches ${what} yet.`;
  const n = results.suggestions.length;
  const discovered = results.suggestions.filter((d) => d.provenance === "discovered").length;
  const split =
    discovered === 0
      ? ""
      : discovered === n
        ? ` (all verified via OpenStreetMap/Wikidata)`
        : ` (${n - discovered} curated by Kai, ${discovered} verified via OpenStreetMap/Wikidata)`;
  return `Showing ${n} ${n === 1 ? "place" : "places"} for ${what}${split}.`;
}

/**
 * A note listing what the model suggested but the app left out, so Kai's
 * reply can't silently contradict what's on screen.
 */
function describeLeftOut(rejected: RejectedPick[], unknownCount: number): string {
  const parts = rejected.map((r) => `${r.destination.name} (${r.why})`);
  if (unknownCount > 0) {
    parts.push(`${unknownCount} ${unknownCount === 1 ? "suggestion that isn't" : "suggestions that aren't"} in Kai's catalog`);
  }
  return parts.length > 0 ? `Left out: ${parts.join("; ")}.` : "";
}

export type ApplyOptions = {
  /** Destination ids the validator removed because they're not in the catalog. */
  droppedIds?: string[];
};

/**
 * Applies a validated planner response to the current planning state and
 * returns the new state to commit. Pure: the chat panel commits the outcome
 * to the stores. Every destination involved is a catalog entry.
 */
export function applyPlannerResponse(
  snapshot: PlannerSnapshot,
  response: PlannerResponse,
  options: ApplyOptions = {},
): PlannerOutcome {
  const travelerContext = applyContext(snapshot.travelerContext, response);
  const activeSearch = applySearch(snapshot.activeSearch, response.search);
  const exclude = excludedIds(snapshot);
  const avoidChanged =
    (travelerContext.avoidInterests ?? []).join() !== (snapshot.travelerContext.avoidInterests ?? []).join();

  let results: DiscoveryResults | null = null;
  let rejectedPickIds: string[] = [];
  let rejectedPicks: RejectedPick[] = [];

  if (response.search.mode !== "keep") {
    ({ results, rejectedPickIds, rejectedPicks } = retrieveSuggestions(
      activeSearch,
      travelerContext,
      exclude,
      response.picks,
    ));
  } else if (avoidChanged && snapshot.suggestions.length > 0) {
    // A new standing exclusion ("no museums") also removes matching places already on screen.
    const input: CatalogSearchInput = {
      search: activeSearch ?? EMPTY_SEARCH,
      travelerContext,
      excludeIds: exclude,
    };
    const kept = snapshot.suggestions.filter((d) => passesHardConstraints(d, input));
    results = {
      suggestions: kept,
      reasons: Object.fromEntries(kept.map((d) => [d.id, snapshot.suggestionReasons[d.id] ?? ""])),
      source: "ai",
    };
  }

  // Itinerary changes, limited to catalog places.
  const approve: Destination[] = [];
  const itineraryOps: ItineraryOperation[] = [];
  const isApproved = (id: string) => snapshot.approvedDestinations.some((d) => d.id === id);
  const { action, destinationIds } = response.itinerary;
  if (action === "add") {
    for (const id of destinationIds) {
      const destination = findDestination(id);
      if (!destination) continue;
      if (!isApproved(id)) approve.push(destination);
      if (snapshot.itineraryStops.length > 0) itineraryOps.push({ type: "add", destination });
    }
    if (snapshot.itineraryStops.length === 0 && approve.length > 0) itineraryOps.push({ type: "build" });
  } else if (action === "remove") {
    for (const stop of snapshot.itineraryStops) {
      if (destinationIds.includes(stop.destinationId)) itineraryOps.push({ type: "remove", stopId: stop.id });
    }
  } else if (action === "build") {
    itineraryOps.push({ type: "build" });
  }

  const leftOut =
    response.search.mode !== "keep" ? describeLeftOut(rejectedPicks, options.droppedIds?.length ?? 0) : "";
  const reply = [response.reply, response.followUpQuestion, leftOut, describeResults(results, activeSearch)]
    .filter(Boolean)
    .join(" ");

  return {
    travelerContext,
    activeSearch,
    results,
    approve,
    itineraryOps,
    reply,
    rejectedPickIds,
    perspectives: response.perspectives ?? null,
  };
}
