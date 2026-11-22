import { INTERESTS, type DiscoverySearch, type PlannerHistoryMessage, type PlannerRequest } from "./types";

const MAX_MESSAGE = 2000;
const MAX_HISTORY = 16;
const MAX_IDS = 60;

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : 0);
const strings = (v: unknown, max = MAX_IDS) =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, max).map((s) => s.slice(0, 80)) : [];

function parseSearch(v: unknown): DiscoverySearch | null {
  if (!isRecord(v)) return null;
  const interests = new Set<string>(INTERESTS);
  return {
    interests: strings(v.interests).filter((i) => interests.has(i)) as DiscoverySearch["interests"],
    excludeInterests: strings(v.excludeInterests).filter((i) => interests.has(i)) as DiscoverySearch["excludeInterests"],
    excludeDestinationIds: strings(v.excludeDestinationIds),
    areas: strings(v.areas) as DiscoverySearch["areas"],
    nearDestinationId: typeof v.nearDestinationId === "string" ? v.nearDestinationId : undefined,
    vibe: v.vibe === "quiet" || v.vibe === "lively" ? v.vibe : undefined,
    maxPriceLevel: v.maxPriceLevel === "low" || v.maxPriceLevel === "moderate" ? v.maxPriceLevel : undefined,
    summary: str(v.summary, 80),
  };
}

/**
 * Validates and size-limits the client's request body before it reaches the
 * model. Throws on a missing message; everything else is coerced to safe defaults.
 */
export function parsePlannerRequest(body: unknown): PlannerRequest {
  if (!isRecord(body)) throw new Error("body must be an object");
  const message = str(body.message, MAX_MESSAGE).trim();
  if (!message) throw new Error("message is required");

  const history: PlannerHistoryMessage[] = (Array.isArray(body.history) ? body.history : [])
    .filter(isRecord)
    .filter((m) => m.role === "user" || m.role === "assistant")
    .slice(-MAX_HISTORY)
    .map((m) => ({ role: m.role as "user" | "assistant", content: str(m.content, MAX_MESSAGE) }));

  const ctx = isRecord(body.travelerContext) ? body.travelerContext : {};
  const dates = isRecord(ctx.travelDates) ? ctx.travelDates : undefined;

  return {
    message,
    history,
    travelerContext: {
      startingLocation: str(ctx.startingLocation, 80),
      durationDays: num(ctx.durationDays),
      budgetUsd: num(ctx.budgetUsd) || undefined,
      travelDates: dates ? { start: str(dates.start, 40), end: str(dates.end, 40) } : undefined,
      travelersCount: num(ctx.travelersCount) || 1,
      interests: strings(ctx.interests, 30),
      avoidInterests: strings(ctx.avoidInterests, 30),
    },
    activeSearch: parseSearch(body.activeSearch),
    currentSuggestionIds: strings(body.currentSuggestionIds),
    approvedIds: strings(body.approvedIds),
    rejectedIds: strings(body.rejectedIds),
    itinerary: (Array.isArray(body.itinerary) ? body.itinerary : [])
      .filter(isRecord)
      .slice(0, MAX_IDS)
      .map((s) => ({ destinationId: str(s.destinationId, 80), day: num(s.day) })),
  };
}
