import type { PerspectiveFilter } from "@/lib/reviews/select";
import type { DestinationArea } from "@/types/travel";

// ── Shared vocabulary ──────────────────────────────────────────────────────
// The LLM must express intent using these values; anything else is dropped
// during validation. They match the destination catalog's tags/categories.

export const INTEREST_VOCABULARY = {
  beaches: "beaches and seaside",
  surfing: "surfing",
  nightlife: "nightlife: bars, clubs, partying, going out",
  food: "food and local cuisine",
  coffee: "coffee farms and cafés",
  culture: "culture, colonial towns, local traditions",
  history: "history and archaeological sites",
  museums: "museums",
  nature: "nature, parks, forests, scenery",
  hiking: "hiking and trails",
  volcanoes: "volcanoes and craters",
  waterfalls: "waterfalls",
  viewpoints: "viewpoints, lookouts and sunset spots",
  lakes: "lakes",
  adventure: "adventure activities",
  relaxation: "relaxing, laid-back places",
  wellness: "wellness, hot springs, spas",
  shopping: "shopping, markets, crafts",
  family: "family-friendly places",
} as const;

export type Interest = keyof typeof INTEREST_VOCABULARY;
export const INTERESTS = Object.keys(INTEREST_VOCABULARY) as Interest[];

export const AREA_LABELS: Record<DestinationArea, string> = {
  coast: "the Pacific coast",
  "san-salvador": "the San Salvador area",
  west: "the western highlands and Ruta de las Flores",
  north: "the north (Chalatenango, Cuscatlán, Cabañas)",
  east: "eastern El Salvador (San Vicente to La Unión)",
};
export const AREAS = Object.keys(AREA_LABELS) as DestinationArea[];

/** "on the Pacific coast", "in the San Salvador area"… */
export function inArea(area: DestinationArea): string {
  return `${area === "coast" ? "on" : "in"} ${AREA_LABELS[area]}`;
}

export type SearchVibe = "quiet" | "lively";
export type PriceCeiling = "low" | "moderate";

/** Radius (straight-line km) for "nearby" requests. */
export const NEARBY_RADIUS_KM = 40;

// ── Discovery search ───────────────────────────────────────────────────────

/**
 * The current destination search — what the traveler is looking for right
 * now. Distinct from their standing preferences (TravelerContext.interests /
 * avoidInterests), which persist across searches.
 */
export type DiscoverySearch = {
  /** Kinds of places to show. Empty = no specific kind requested. */
  interests: Interest[];
  /** Kinds of places to leave out of this search. */
  excludeInterests: Interest[];
  /** Specific catalog places to leave out (e.g. "replace these"). */
  excludeDestinationIds: string[];
  /** Restrict to these regions. Empty = anywhere. */
  areas: DestinationArea[];
  /** Only places within NEARBY_RADIUS_KM of this catalog place. */
  nearDestinationId?: string;
  vibe?: SearchVibe;
  /** Only places with a known estimated price at or below this level. */
  maxPriceLevel?: PriceCeiling;
  /** Short human-readable description, e.g. "Waterfalls near the coast". */
  summary: string;
};

export const EMPTY_SEARCH: DiscoverySearch = {
  interests: [],
  excludeInterests: [],
  excludeDestinationIds: [],
  areas: [],
  summary: "",
};

// ── Planner response (what the LLM returns, after validation) ─────────────

/** How this message affects the current search. */
export type SearchMode =
  /** Start a different search (new category, "show me lakes instead"). */
  | "new"
  /** Adjust the current search ("quieter", "also nightlife", "cheaper"). */
  | "refine"
  /** Leave the current results alone (info question, trip details only…). */
  | "keep";

export type PlannerSearchUpdate = {
  mode: SearchMode;
  interests: Interest[];
  excludeInterests: Interest[];
  excludeDestinationIds: string[];
  areas: DestinationArea[];
  /** undefined = unchanged, null = clear. */
  nearDestinationId?: string | null;
  vibe?: SearchVibe | null;
  maxPriceLevel?: PriceCeiling | null;
  summary?: string;
};

/** Trip details stated or changed in this message. undefined = unchanged, null = cleared. */
export type PlannerContextUpdate = {
  startingLocation?: string | null;
  durationDays?: number | null;
  budgetUsd?: number | null;
  travelDates?: { start: string; end: string } | null;
  travelersCount?: number | null;
};

/** Standing preferences that persist across searches. */
export type PlannerPreferenceUpdate = {
  addInterests: Interest[];
  removeInterests: Interest[];
  /** Things the traveler never wants suggested ("I don't like museums"). */
  avoid: Interest[];
  /** Previously avoided things that are OK again. */
  unavoid: Interest[];
};

export type PlannerItineraryAction = {
  action: "none" | "build" | "add" | "remove";
  destinationIds: string[];
};

/** A catalog place the planner chose for this request, with why it fits. */
export type PlannerPick = { id: string; reason: string };

export type PlannerResponse = {
  context: PlannerContextUpdate;
  preferences: PlannerPreferenceUpdate;
  search: PlannerSearchUpdate;
  picks: PlannerPick[];
  itinerary: PlannerItineraryAction;
  /** What Kai says back. */
  reply: string;
  /** Only when genuinely needed to fulfil the request; otherwise null. */
  followUpQuestion: string | null;
  /**
   * Point the traveler to Local Perspectives (undecided, "surprise me", less
   * touristy, outside the capital…). Absent/null = don't.
   */
  perspectives?: PerspectiveFilter | null;
};

// ── Request (what the client sends the planner route) ─────────────────────

export type PlannerHistoryMessage = { role: "user" | "assistant"; content: string };

export type PlannerRequest = {
  message: string;
  history: PlannerHistoryMessage[];
  travelerContext: {
    startingLocation: string;
    durationDays: number;
    budgetUsd?: number;
    travelDates?: { start: string; end: string };
    travelersCount: number;
    interests: string[];
    avoidInterests: string[];
  };
  activeSearch: DiscoverySearch | null;
  currentSuggestionIds: string[];
  approvedIds: string[];
  rejectedIds: string[];
  itinerary: { destinationId: string; day: number }[];
};

/** Where the suggestions on screen came from, so the UI can label them honestly. */
export type SuggestionSource = "ai" | "basic" | "starter";
