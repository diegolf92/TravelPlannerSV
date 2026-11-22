// Runtime selection: which perspective to show next. Pure and deterministic
// for a given seed, so it can be tested without a browser.
import { getInterestMatches } from "@/lib/discover-destinations";
import { haversineKm } from "@/lib/discovery/geo";
import type { Destination } from "@/types/travel";
import { stableHash } from "./curate";
import type { Perspective } from "./types";

export type PerspectiveMode =
  /** A varied pick from anywhere in the country. */
  | "surprise"
  /** Places in one department. */
  | "region"
  /** Places outside the San Salvador metropolitan area. */
  | "beyond-capital";

export type PerspectiveFilter = { mode: PerspectiveMode; department?: string };

export const PERSPECTIVE_MODES: { mode: PerspectiveMode; label: string }[] = [
  { mode: "surprise", label: "Surprise me" },
  { mode: "beyond-capital", label: "Beyond the capital" },
  { mode: "region", label: "Explore a region" },
];

/** Center of San Salvador (Plaza Barrios). */
const SAN_SALVADOR_CENTER = { lat: 13.6989, lng: -89.1914 };
/** Straight-line radius treated as the capital's metropolitan area (Santa Tecla, Antiguo Cuscatlán, Soyapango…). */
export const CAPITAL_AREA_RADIUS_KM = 15;

export function isCapitalArea(place: Destination): boolean {
  if (place.latitude !== undefined && place.longitude !== undefined) {
    return haversineKm(SAN_SALVADOR_CENTER.lat, SAN_SALVADOR_CENTER.lng, place.latitude, place.longitude) <= CAPITAL_AREA_RADIUS_KM;
  }
  return place.department === "San Salvador";
}

export type SelectionInput = {
  /** Generated perspectives. */
  pool: Perspective[];
  /** Resolves a perspective's place in KAI's verified registry (undefined = not verified → never shown). */
  findPlace: (id: string) => Destination | undefined;
  filter: PerspectiveFilter;
  /** Perspectives the traveler dismissed — never shown again. */
  dismissedIds: string[];
  /** Perspectives already shown, oldest first. */
  history: string[];
  /** Places already approved, planned or passed on — not suggested again. */
  excludeDestinationIds: string[];
  /** The traveler's interests, used as a gentle boost when present. */
  interests?: string[];
  /** Varies the pick between calls; same seed → same result. */
  seed: number;
};

/**
 * Why the pick doesn't exactly fit the filter, so the UI can say so:
 * - "recycled": every matching perspective was already shown; this is the one seen longest ago.
 * - "relaxed": nothing matches the filter (e.g. no verified place in that department); picked from anywhere.
 */
export type SelectionFallback = "recycled" | "relaxed" | null;

export type Selection = { perspective: Perspective; place: Destination; fallback: SelectionFallback };

/** Number of most recently shown places that should not come back immediately. */
const RECENT_PLACES = 4;
/** Number of most recently shown departments to steer away from (variety across the country). */
const RECENT_DEPARTMENTS = 2;

function matchesFilter(place: Destination, filter: PerspectiveFilter): boolean {
  if (filter.mode === "region") return !filter.department || place.department === filter.department;
  if (filter.mode === "beyond-capital") return !isCapitalArea(place);
  return true;
}

/** Deterministic pseudo-random number in [0, 1) for a seed and key. */
function jitter(seed: number, key: string): number {
  return stableHash(`${seed}:${key}`) / 2 ** 32;
}

/**
 * Picks the next perspective to show. Preference order: unseen perspectives
 * that match the filter, scored for variety (places and departments not
 * shown recently, places with fewer perspectives in the pool, interests);
 * then the matching perspective seen longest ago; then — if nothing matches
 * the filter at all — the best unseen pick from anywhere. Returns null only
 * when every perspective is dismissed or about an excluded place.
 */
export function selectPerspective(input: SelectionInput): Selection | null {
  const dismissed = new Set(input.dismissedIds);
  const excluded = new Set(input.excludeDestinationIds);

  const usable: Selection[] = [];
  for (const perspective of input.pool) {
    if (dismissed.has(perspective.id) || excluded.has(perspective.destinationId)) continue;
    const place = input.findPlace(perspective.destinationId);
    if (place) usable.push({ perspective, place, fallback: null });
  }
  if (usable.length === 0) return null;

  const historyIndex = new Map<string, number>();
  input.history.forEach((id, index) => historyIndex.set(id, index));
  const byId = new Map(input.pool.map((p) => [p.id, p]));
  const shownPlaces = input.history.map((id) => byId.get(id)?.destinationId).filter((id): id is string => Boolean(id));
  const recentPlaces = new Set(shownPlaces.slice(-RECENT_PLACES));
  const shownCount = new Map<string, number>();
  shownPlaces.forEach((id) => shownCount.set(id, (shownCount.get(id) ?? 0) + 1));
  const recentDepartments = new Set(
    shownPlaces
      .slice(-RECENT_DEPARTMENTS)
      .map((id) => input.findPlace(id)?.department)
      .filter(Boolean),
  );
  const poolCount = new Map<string, number>();
  usable.forEach(({ perspective }) => poolCount.set(perspective.destinationId, (poolCount.get(perspective.destinationId) ?? 0) + 1));
  const interests = input.interests ?? [];

  const score = ({ perspective, place }: Selection) =>
    -(recentPlaces.has(place.id) ? 10 : 0) -
    3 * (shownCount.get(place.id) ?? 0) -
    (input.filter.mode !== "region" && recentDepartments.has(place.department) ? 2 : 0) -
    0.5 * Math.log2(poolCount.get(place.id) ?? 1) +
    (interests.length > 0 && getInterestMatches(place, interests).length > 0 ? 1.5 : 0) +
    1.5 * jitter(input.seed, perspective.id);

  const best = (candidates: Selection[]) =>
    candidates.reduce((a, b) => (score(b) > score(a) || (score(b) === score(a) && b.perspective.id < a.perspective.id) ? b : a));

  const matching = usable.filter(({ place }) => matchesFilter(place, input.filter));
  const unseenMatching = matching.filter(({ perspective }) => !historyIndex.has(perspective.id));
  if (unseenMatching.length > 0) return best(unseenMatching);

  if (matching.length > 0) {
    // Everything here was shown already: bring back the one seen longest ago
    // (but not the one on screen right now, if there's any alternative).
    const current = input.history[input.history.length - 1];
    const options = matching.length > 1 ? matching.filter(({ perspective }) => perspective.id !== current) : matching;
    const oldest = options.reduce((a, b) =>
      (historyIndex.get(b.perspective.id) ?? -1) < (historyIndex.get(a.perspective.id) ?? -1) ? b : a,
    );
    return { ...oldest, fallback: "recycled" };
  }

  const unseen = usable.filter(({ perspective }) => !historyIndex.has(perspective.id));
  return { ...best(unseen.length > 0 ? unseen : usable), fallback: "relaxed" };
}

/** Departments that have at least one usable perspective, for the region picker. */
export function departmentsWithPerspectives(
  pool: Perspective[],
  findPlace: (id: string) => Destination | undefined,
): string[] {
  const departments = new Set<string>();
  for (const p of pool) {
    const department = findPlace(p.destinationId)?.department;
    if (department) departments.add(department);
  }
  return [...departments].sort((a, b) => a.localeCompare(b, "es"));
}
