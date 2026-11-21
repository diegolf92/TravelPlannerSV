import { destinationCatalog } from "@/lib/destination-catalog";
import type { Destination, TravelerContext } from "@/types/travel";

export type DiscoveryOptions = {
  /** Maximum number of destinations to return. Defaults to 6. */
  limit?: number;
  /** Maximum destinations sharing any one category, to keep variety. Defaults to 2. */
  maxPerCategory?: number;
};

const DEFAULT_LIMIT = 6;
const DEFAULT_MAX_PER_CATEGORY = 2;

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

/** +2 for a matching budget tier, -2 for the opposite extreme, 0 otherwise/unknown. */
function scoreBudgetFit(destination: Destination, context: TravelerContext): number {
  const destinationTier = destinationCostTier(destination);
  const travelerTier = travelerBudgetTier(context);
  if (!destinationTier || !travelerTier) return 0;

  if (destinationTier === travelerTier) return 2;

  const isOppositeExtreme =
    (destinationTier === "low" && travelerTier === "high") ||
    (destinationTier === "high" && travelerTier === "low");

  return isOppositeExtreme ? -2 : 0;
}

/** +2 if the destination comfortably fits the trip length, -1 if it alone would exceed it. */
function scoreDurationFit(destination: Destination, context: TravelerContext): number {
  if (context.durationDays <= 0) return 0;
  return destination.estimatedVisitDays <= context.durationDays ? 2 : -1;
}

/** +4 per traveler interest that matches one of the destination's tags. */
function scoreInterestMatch(destination: Destination, context: TravelerContext): number {
  if (context.interests.length === 0) return 0;
  const interests = new Set(context.interests.map((interest) => interest.toLowerCase()));
  const matches = destination.tags.filter((tag) => interests.has(tag.toLowerCase()));
  return matches.length * 4;
}

function scoreDestination(destination: Destination, context: TravelerContext): number {
  return (
    scoreInterestMatch(destination, context) +
    scoreBudgetFit(destination, context) +
    scoreDurationFit(destination, context)
  );
}

type ScoredDestination = { destination: Destination; score: number };

/**
 * Greedily takes the highest-scoring destinations while capping how many
 * share any one category, so results stay varied instead of, say, six beaches.
 * When every candidate scores the same (an empty/insufficient context), this
 * still produces a sensible spread because the cap forces variety and the
 * sort is stable, preserving the catalog's natural category order.
 */
function pickDiverseTopResults(
  ranked: ScoredDestination[],
  limit: number,
  maxPerCategory: number,
): Destination[] {
  const categoryCounts = new Map<string, number>();
  const selected: Destination[] = [];
  const deferred: Destination[] = [];

  for (const { destination } of ranked) {
    if (selected.length >= limit) break;

    const isCategorySaturated = destination.categories.some(
      (category) => (categoryCounts.get(category) ?? 0) >= maxPerCategory,
    );

    if (isCategorySaturated) {
      deferred.push(destination);
      continue;
    }

    selected.push(destination);
    destination.categories.forEach((category) =>
      categoryCounts.set(category, (categoryCounts.get(category) ?? 0) + 1),
    );
  }

  // If category caps left room unfilled (too few varied candidates), top up
  // with the next-best scoring destinations regardless of category.
  for (const destination of deferred) {
    if (selected.length >= limit) break;
    selected.push(destination);
  }

  return selected;
}

/**
 * Deterministically ranks the destination catalog against a traveler's
 * context and returns a varied top set. With no meaningful context yet
 * (no interests, budget, or duration), every destination scores the same,
 * so the result is effectively a diverse "starter" set rather than a
 * personalized one — callers don't need a separate code path for that case.
 */
export function discoverDestinations(
  context: TravelerContext,
  excludeIds: string[] = [],
  options: DiscoveryOptions = {},
): Destination[] {
  const limit = options.limit ?? DEFAULT_LIMIT;
  const maxPerCategory = options.maxPerCategory ?? DEFAULT_MAX_PER_CATEGORY;
  const excluded = new Set(excludeIds);

  const ranked = destinationCatalog
    .filter((destination) => !excluded.has(destination.id))
    .map((destination) => ({ destination, score: scoreDestination(destination, context) }))
    .sort((a, b) => b.score - a.score);

  return pickDiverseTopResults(ranked, limit, maxPerCategory);
}
