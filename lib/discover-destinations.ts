import { destinationCatalog } from "@/lib/destination-catalog";
import type { Destination, DestinationCategory, TravelerContext } from "@/types/travel";

export type DiscoveryOptions = {
  /** Maximum number of destinations to return. Defaults to 6. */
  limit?: number;
};

const DEFAULT_LIMIT = 6;

/**
 * When the traveler has stated interests but fewer than this many places
 * match them, the list is topped up with general ideas so it isn't nearly
 * empty. Those extras are identifiable (no interest matches) and the UI and
 * chat reply label them as not a direct match.
 */
const MIN_RESULTS_WITH_INTERESTS = 3;

// Interest is the traveler's stated preference, so it dominates the score.
// Budget and trip length only nudge places within the same level of relevance.
const STRONG_MATCH_POINTS = 10; // interest is the place's primary character (its category)
const PARTIAL_MATCH_POINTS = 5; // interest is something the place is also good for (a tag)
const DURATION_FITS_POINTS = 1;
const DURATION_TOO_LONG_POINTS = -3;
const BUDGET_FIT_POINTS = 2;
const BUDGET_MISMATCH_POINTS = -2;
// Diversity only reorders places within the same level of interest relevance
// (see fillWithDiversity), so it can never push a weaker match above a
// stronger one. Repeating a place's primary category costs more than sharing
// a secondary one.
const SAME_PRIMARY_CATEGORY_PENALTY = 3;
const SHARED_CATEGORY_PENALTY = 1;

// Interest labels (lib/extract-travel-info.ts) mapped to the destination
// category that means "this place is primarily about that".
const INTEREST_CATEGORY: Record<string, DestinationCategory> = {
  surfing: "surf",
  beaches: "beach",
  volcanoes: "volcano",
  nature: "nature",
  food: "food",
  culture: "culture",
  history: "history",
  nightlife: "nightlife",
  coffee: "coffee",
  adventure: "adventure",
  shopping: "shopping",
  wellness: "wellness",
  family: "family",
  lakes: "lake",
  waterfalls: "waterfall",
  viewpoints: "viewpoint",
};

export type InterestMatch = {
  interest: string;
  /** "strong": the place is primarily about it; "partial": the place is also good for it. */
  strength: "strong" | "partial";
};

/** Which of the traveler's interests a destination matches, strongest first. */
export function getInterestMatches(destination: Destination, interests: string[]): InterestMatch[] {
  const tags = new Set(destination.tags.map((tag) => tag.toLowerCase()));
  const matches: InterestMatch[] = [];
  for (const raw of interests) {
    const interest = raw.toLowerCase();
    const category = INTEREST_CATEGORY[interest];
    if (category && destination.categories.includes(category)) {
      matches.push({ interest, strength: "strong" });
    } else if (tags.has(interest)) {
      matches.push({ interest, strength: "partial" });
    }
  }
  return matches.sort((a, b) => (a.strength === b.strength ? 0 : a.strength === "strong" ? -1 : 1));
}

// Rough per-person, per-day/visit price tiers (USD) — used only to compare a
// destination's estimated cost against the traveler's stated budget, not a
// claim about real-world pricing precision.
type CostTier = "low" | "moderate" | "high";

function costTierForAmount(amount: number): CostTier {
  if (amount <= 25) return "low";
  if (amount <= 60) return "moderate";
  return "high";
}

function destinationCostTier(destination: Destination): CostTier | undefined {
  const cost = destination.estimatedCost;
  if (!cost) return undefined;
  return costTierForAmount((cost.minAmount + cost.maxAmount) / 2);
}

function travelerBudgetTier(context: TravelerContext): CostTier | undefined {
  if (!context.budget || context.durationDays <= 0) return undefined;
  return costTierForAmount(context.budget.amount / context.durationDays);
}

/** Small bonus for a matching price tier, small penalty for the opposite extreme, 0 if unknown. */
function scoreBudgetFit(destination: Destination, context: TravelerContext): number {
  const destinationTier = destinationCostTier(destination);
  const travelerTier = travelerBudgetTier(context);
  if (!destinationTier || !travelerTier) return 0;

  if (destinationTier === travelerTier) return BUDGET_FIT_POINTS;

  const isOppositeExtreme =
    (destinationTier === "low" && travelerTier === "high") ||
    (destinationTier === "high" && travelerTier === "low");

  return isOppositeExtreme ? BUDGET_MISMATCH_POINTS : 0;
}

/** Small bonus if the place fits the trip length, a penalty if it alone would exceed it. */
function scoreDurationFit(destination: Destination, context: TravelerContext): number {
  if (context.durationDays <= 0) return 0;
  return destination.estimatedVisitDays <= context.durationDays
    ? DURATION_FITS_POINTS
    : DURATION_TOO_LONG_POINTS;
}

function scoreInterestMatches(matches: InterestMatch[]): number {
  return matches.reduce(
    (sum, match) => sum + (match.strength === "strong" ? STRONG_MATCH_POINTS : PARTIAL_MATCH_POINTS),
    0,
  );
}

type Candidate = {
  destination: Destination;
  matches: InterestMatch[];
  /** Points from interest matches alone — the relevance tier. */
  relevance: number;
  /** relevance plus the small budget/duration adjustments. */
  score: number;
  /** Catalog position, for stable tie-breaking. */
  index: number;
};

function diversityPenalty(candidate: Destination, selected: Candidate[]): number {
  return selected.reduce((penalty, { destination }) => {
    if (destination.categories[0] === candidate.categories[0]) penalty += SAME_PRIMARY_CATEGORY_PENALTY;
    if (destination.categories.some((c) => candidate.categories.includes(c))) penalty += SHARED_CATEGORY_PENALTY;
    return penalty;
  }, 0);
}

/**
 * Adds candidates from `pool` until `selected` holds `target` items. Each
 * pick takes the most relevant remaining candidate; only among equally
 * relevant ones do budget/duration fit and variety (fewer category overlaps
 * with what's already picked) decide.
 */
function fillWithDiversity(selected: Candidate[], pool: Candidate[], target: number): void {
  const remaining = pool.filter((candidate) => !selected.includes(candidate));
  while (selected.length < target && remaining.length > 0) {
    let bestIndex = 0;
    remaining.forEach((candidate, i) => {
      const best = remaining[bestIndex];
      if (candidate.relevance !== best.relevance) {
        if (candidate.relevance > best.relevance) bestIndex = i;
        return;
      }
      const value = candidate.score - candidate.relevance - diversityPenalty(candidate.destination, selected);
      const bestValue = best.score - best.relevance - diversityPenalty(best.destination, selected);
      if (value > bestValue) bestIndex = i;
    });
    selected.push(remaining.splice(bestIndex, 1)[0]);
  }
}

/**
 * Ranks the destination catalog against a traveler's context.
 *
 * With stated interests:
 * 1. Only places matching at least one interest are candidates. A place
 *    whose primary category is the interest ("strong") outranks one that's
 *    merely also good for it ("partial"); places matching several interests
 *    score for each.
 * 2. Every interest gets its best match first (in the order the traveler
 *    mentioned them), so a mixed request covers each interest.
 * 3. The rest of the list is filled by score, with a diversity tie-break.
 * 4. Budget and trip length adjust scores slightly but never outweigh an
 *    interest match.
 * 5. Only if fewer than MIN_RESULTS_WITH_INTERESTS places match is the list
 *    topped up with general ideas (identifiable via getInterestMatches → []).
 *
 * Without interests it returns a varied starter set. Results are ordered by
 * score, best first. Deterministic: same context, same output.
 */
export function discoverDestinations(
  context: TravelerContext,
  excludeIds: string[] = [],
  options: DiscoveryOptions = {},
): Destination[] {
  const limit = options.limit ?? DEFAULT_LIMIT;
  const excluded = new Set(excludeIds);
  const interests = context.interests.map((interest) => interest.toLowerCase());

  const candidates: Candidate[] = destinationCatalog
    .filter((destination) => !excluded.has(destination.id))
    .map((destination, index) => {
      const matches = getInterestMatches(destination, interests);
      const relevance = scoreInterestMatches(matches);
      const score =
        relevance + scoreBudgetFit(destination, context) + scoreDurationFit(destination, context);
      return { destination, matches, relevance, score, index };
    })
    .sort((a, b) => b.score - a.score || a.index - b.index);

  const selected: Candidate[] = [];

  if (interests.length === 0) {
    fillWithDiversity(selected, candidates, limit);
    return selected.map((candidate) => candidate.destination);
  }

  const matching = candidates.filter((candidate) => candidate.matches.length > 0);

  for (const interest of interests) {
    if (selected.length >= limit) break;
    const best = matching.find(
      (candidate) =>
        !selected.includes(candidate) && candidate.matches.some((match) => match.interest === interest),
    );
    if (best) selected.push(best);
  }

  fillWithDiversity(selected, matching, limit);

  if (selected.length < MIN_RESULTS_WITH_INTERESTS) {
    const general = candidates.filter((candidate) => candidate.matches.length === 0);
    fillWithDiversity(selected, general, Math.min(MIN_RESULTS_WITH_INTERESTS, limit));
  }

  return selected
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((candidate) => candidate.destination);
}

/** How many destinations match at least one of the traveler's interests. */
export function countInterestMatches(destinations: Destination[], interests: string[]): number {
  return destinations.filter((destination) => getInterestMatches(destination, interests).length > 0).length;
}
