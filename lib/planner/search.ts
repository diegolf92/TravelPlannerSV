import { getInterestMatches } from "@/lib/discover-destinations";
import { findPlace, getAllPlaces } from "@/lib/places/registry";
import type { Destination, TravelerContext } from "@/types/travel";
import { NEARBY_RADIUS_KM, inArea, type DiscoverySearch } from "./types";

export type CatalogSearchInput = {
  search: DiscoverySearch;
  travelerContext: TravelerContext;
  /** Places already approved or passed on. */
  excludeIds: string[];
  limit?: number;
};

export type SearchMatch = { destination: Destination; reason: string; score: number };

const DEFAULT_LIMIT = 6;
const PRICE_ORDER = { low: 0, moderate: 1, high: 2 } as const;

/** Estimated price level derived from the catalog's cost estimate; undefined when there is none. */
export function priceLevelOf(destination: Destination): keyof typeof PRICE_ORDER | undefined {
  const cost = destination.estimatedCost;
  if (!cost) return undefined;
  const average = (cost.minAmount + cost.maxAmount) / 2;
  return average <= 25 ? "low" : average <= 60 ? "moderate" : "high";
}

/** Straight-line distance in km (haversine). Not a travel distance. */
export function distanceKm(a: Destination, b: Destination): number | undefined {
  if (a.latitude === undefined || a.longitude === undefined || b.latitude === undefined || b.longitude === undefined) {
    return undefined;
  }
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

/** Any place KAI knows by id: curated, imported or discovered this session. */
export function findDestination(id: string | undefined): Destination | undefined {
  return findPlace(id);
}

/** True when the search asks for something specific (otherwise a starter set is appropriate). */
export function hasSearchCriteria(search: DiscoverySearch | null | undefined): search is DiscoverySearch {
  return Boolean(
    search &&
      (search.interests.length > 0 ||
        search.areas.length > 0 ||
        search.nearDestinationId ||
        search.vibe ||
        search.maxPriceLevel),
  );
}

/**
 * Rules a destination must satisfy to be shown for this search — applied to
 * catalog retrieval and to the AI planner's own picks alike, so exclusions,
 * area, "nearby", vibe and price limits always hold.
 */
export function passesHardConstraints(destination: Destination, input: CatalogSearchInput): boolean {
  return constraintViolation(destination, input) === undefined;
}

/**
 * Which hard constraint a destination breaks, as a short phrase for the
 * traveler ("outside the area you asked for"), or undefined if it passes.
 * The single source of truth for passesHardConstraints.
 */
export function constraintViolation(destination: Destination, input: CatalogSearchInput): string | undefined {
  const { search, travelerContext, excludeIds } = input;
  if (excludeIds.includes(destination.id)) return "already approved or passed on";
  if (search.excludeDestinationIds.includes(destination.id)) return "you asked for other options";

  const avoid = [...(travelerContext.avoidInterests ?? []), ...search.excludeInterests];
  const avoided = getInterestMatches(destination, avoid).map((m) => m.interest);
  if (avoided.length > 0) return `you asked to avoid ${avoided.join(", ")}`;

  if (search.areas.length > 0 && (!destination.area || !search.areas.includes(destination.area))) {
    return "outside the area you asked for";
  }

  if (search.nearDestinationId) {
    if (destination.id === search.nearDestinationId) return "it's the place you're searching around";
    const anchor = findDestination(search.nearDestinationId);
    const km = anchor ? distanceKm(anchor, destination) : undefined;
    if (km === undefined || km > NEARBY_RADIUS_KM) {
      return `more than ${NEARBY_RADIUS_KM} km from ${anchor?.name ?? "the place you chose"}`;
    }
  }

  if (search.vibe === "quiet" && destination.vibe === "lively") return "too lively for a quieter search";
  if (search.vibe === "lively" && destination.vibe === "quiet") return "too quiet for a livelier search";

  if (search.maxPriceLevel) {
    const level = priceLevelOf(destination);
    if (!level) return "no cost estimate in Kai's catalog";
    if (PRICE_ORDER[level] > PRICE_ORDER[search.maxPriceLevel]) return "above your price limit";
  }

  return undefined;
}

/** Plain-language reason a place fits the search, built from catalog data only. */
export function describeMatch(destination: Destination, input: CatalogSearchInput): string {
  const { search } = input;
  const parts: string[] = [];
  const matched = getInterestMatches(destination, search.interests).map((m) => m.interest);
  if (matched.length > 0) parts.push(`Matches ${matched.join(", ")}`);
  if (search.areas.length > 0 && destination.area) parts.push(inArea(destination.area));
  if (search.nearDestinationId) {
    const anchor = findDestination(search.nearDestinationId);
    const km = anchor ? distanceKm(anchor, destination) : undefined;
    if (anchor && km !== undefined) parts.push(`about ${Math.max(1, Math.round(km))} km from ${anchor.name} (straight line)`);
  }
  if (search.vibe && destination.vibe) parts.push(`${destination.vibe} atmosphere`);
  if (search.maxPriceLevel) parts.push(`${priceLevelOf(destination)} estimated cost`);
  if (parts.length === 0) return "Fits your current preferences";
  const sentence = parts.join(" · ");
  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
}

function scoreDestination(destination: Destination, input: CatalogSearchInput): number {
  const { search, travelerContext } = input;
  let score = 0;
  for (const match of getInterestMatches(destination, search.interests)) {
    score += match.strength === "strong" ? 10 : 5;
  }
  // Standing preferences nudge the order but never outweigh what was asked for now.
  const standing = travelerContext.interests.filter((i) => !search.interests.includes(i as never));
  for (const match of getInterestMatches(destination, standing)) {
    score += match.strength === "strong" ? 2 : 1;
  }
  if (search.vibe && destination.vibe === search.vibe) score += 2;
  if (search.maxPriceLevel && priceLevelOf(destination) === "low") score += 1;
  if (search.nearDestinationId) {
    const anchor = findDestination(search.nearDestinationId);
    const km = anchor ? distanceKm(anchor, destination) : undefined;
    if (km !== undefined) score += Math.max(0, (NEARBY_RADIUS_KM - km) / 10);
  }
  if (travelerContext.durationDays > 0) {
    score += destination.estimatedVisitDays <= travelerContext.durationDays ? 0.5 : -3;
  }
  return score;
}

/** Points from the requested kinds alone — the relevance tier diversity can't override. */
function relevanceOf(destination: Destination, search: DiscoverySearch): number {
  return getInterestMatches(destination, search.interests).reduce(
    (sum, m) => sum + (m.strength === "strong" ? 10 : 5),
    0,
  );
}

/** Curated places carry local knowledge; well-documented discovered places come next. */
function provenanceBonus(destination: Destination): number {
  return destination.provenance === "discovered" ? Math.min(destination.notability ?? 0, 8) * 0.15 : 1.5;
}

/**
 * Retrieves places for a search from everything KAI knows (curated catalog,
 * imported and session-discovered places). When specific kinds were
 * requested, only places matching at least one of them are returned — never
 * unrelated filler. Results are chosen by relevance first; among equally
 * relevant places, each next pick favors departments and kinds not shown
 * yet, so results spread across the country instead of clustering.
 */
export function searchCatalog(input: CatalogSearchInput): SearchMatch[] {
  const { search } = input;
  if (!hasSearchCriteria(search)) return [];

  const remaining = getAllPlaces()
    .map((destination, index) => ({ destination, index }))
    .filter(({ destination }) => passesHardConstraints(destination, input))
    .filter(
      ({ destination }) =>
        search.interests.length === 0 || getInterestMatches(destination, search.interests).length > 0,
    )
    .map(({ destination, index }) => ({
      destination,
      index,
      relevance: relevanceOf(destination, search),
      score: scoreDestination(destination, input) + provenanceBonus(destination),
    }));

  const limit = input.limit ?? DEFAULT_LIMIT;
  const chosen: typeof remaining = [];
  while (chosen.length < limit && remaining.length > 0) {
    let best = 0;
    let bestValue = -Infinity;
    remaining.forEach((candidate, i) => {
      const sameDepartment = chosen.filter((c) => c.destination.department === candidate.destination.department).length;
      const sameKind = chosen.filter(
        (c) => (c.destination.kind ?? c.destination.categories[0]) === (candidate.destination.kind ?? candidate.destination.categories[0]),
      ).length;
      const value =
        candidate.relevance * 1000 + candidate.score - sameDepartment * 1.5 - sameKind * 0.75 - candidate.index * 1e-6;
      if (value > bestValue) {
        bestValue = value;
        best = i;
      }
    });
    chosen.push(remaining.splice(best, 1)[0]);
  }

  return chosen.map(({ destination, score }) => ({ destination, score, reason: describeMatch(destination, input) }));
}
