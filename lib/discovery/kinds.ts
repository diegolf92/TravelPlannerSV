import type { DestinationCategory } from "@/types/travel";

/**
 * Kinds of real-world places KAI can discover. Deliberately limited to
 * stable places (nature, landmarks, sites, towns) whose existence and
 * character rarely change — no bars, restaurants or shops, whose open/closed
 * status would need live verification.
 */
export type PlaceKind =
  | "waterfall"
  | "beach"
  | "viewpoint"
  | "volcano"
  | "lake"
  | "hot_spring"
  | "archaeological_site"
  | "museum"
  | "protected_area"
  | "peak"
  | "town";

export type KindDefinition = {
  label: string;
  /** Overpass QL selectors (without area filter); each must also have a name. */
  osm: string[];
  /** Wikidata classes (instances or subclasses count). */
  wikidata: string[];
  categories: DestinationCategory[];
  /** Interest-vocabulary tags (lib/planner/types.ts) the place matches. */
  tags: string[];
  /**
   * Typical visit length by place type — an estimate used for itinerary
   * planning only, shown as such; never a claim about this specific place.
   */
  visit: { label: string; days: number };
};

export const PLACE_KINDS: Record<PlaceKind, KindDefinition> = {
  waterfall: {
    label: "Waterfall",
    osm: ['nwr["natural"="waterfall"]', 'nwr["waterway"="waterfall"]'],
    wikidata: ["Q34038"],
    categories: ["waterfall", "nature"],
    tags: ["waterfalls", "nature"],
    visit: { label: "Half-day (typical for a waterfall)", days: 0.5 },
  },
  beach: {
    label: "Beach",
    osm: ['nwr["natural"="beach"]'],
    wikidata: ["Q40080"],
    categories: ["beach"],
    tags: ["beaches", "relaxation"],
    visit: { label: "Full day (typical for a beach)", days: 1 },
  },
  viewpoint: {
    label: "Viewpoint",
    osm: ['nwr["tourism"="viewpoint"]'],
    wikidata: [],
    categories: ["viewpoint", "nature"],
    tags: ["viewpoints", "nature"],
    visit: { label: "1–2 hours (typical for a viewpoint)", days: 0.5 },
  },
  volcano: {
    label: "Volcano",
    osm: ['nwr["natural"="volcano"]'],
    wikidata: ["Q8072"],
    categories: ["volcano", "nature", "adventure"],
    tags: ["volcanoes", "hiking", "nature", "adventure"],
    visit: { label: "Half-day (typical for a volcano hike)", days: 0.5 },
  },
  lake: {
    label: "Lake",
    osm: ['nwr["natural"="water"]["water"~"^(lake|lagoon|reservoir)$"]'],
    wikidata: ["Q23397"],
    categories: ["lake", "nature"],
    tags: ["lakes", "nature", "relaxation"],
    visit: { label: "Half-day (typical for a lake)", days: 0.5 },
  },
  hot_spring: {
    label: "Hot spring",
    osm: ['nwr["natural"="hot_spring"]', 'nwr["leisure"="water_park"]["natural"="hot_spring"]'],
    wikidata: ["Q177380"],
    categories: ["wellness", "nature"],
    tags: ["wellness", "relaxation", "nature"],
    visit: { label: "Half-day (typical for hot springs)", days: 0.5 },
  },
  archaeological_site: {
    label: "Archaeological site",
    osm: ['nwr["historic"="archaeological_site"]'],
    wikidata: ["Q839954"],
    categories: ["history", "culture"],
    tags: ["history", "culture"],
    visit: { label: "Half-day (typical for a site visit)", days: 0.5 },
  },
  museum: {
    label: "Museum",
    osm: ['nwr["tourism"="museum"]'],
    wikidata: ["Q33506"],
    categories: ["culture", "history"],
    tags: ["museums", "culture"],
    visit: { label: "1–2 hours (typical for a museum)", days: 0.5 },
  },
  protected_area: {
    label: "Protected natural area",
    osm: ['nwr["boundary"="protected_area"]', 'nwr["leisure"="nature_reserve"]', 'nwr["boundary"="national_park"]'],
    wikidata: ["Q473972"],
    categories: ["nature", "adventure"],
    tags: ["nature", "hiking"],
    visit: { label: "Full day (typical for a nature reserve)", days: 1 },
  },
  peak: {
    label: "Mountain peak",
    osm: ['node["natural"="peak"]["ele"]'],
    wikidata: [],
    categories: ["nature", "adventure"],
    tags: ["hiking", "nature", "adventure"],
    visit: { label: "Half-day (typical for a summit hike)", days: 0.5 },
  },
  town: {
    label: "Town",
    osm: ['node["place"="town"]'],
    wikidata: [],
    categories: ["culture"],
    tags: ["culture"],
    visit: { label: "Half-day (typical for a town visit)", days: 0.5 },
  },
};

export const ALL_KINDS = Object.keys(PLACE_KINDS) as PlaceKind[];

/** Which kinds of real places to look for, for each interest in the vocabulary. */
const INTEREST_KINDS: Record<string, PlaceKind[]> = {
  waterfalls: ["waterfall"],
  beaches: ["beach"],
  viewpoints: ["viewpoint"],
  volcanoes: ["volcano"],
  lakes: ["lake"],
  wellness: ["hot_spring"],
  history: ["archaeological_site"],
  museums: ["museum"],
  culture: ["town", "museum", "archaeological_site"],
  nature: ["protected_area", "waterfall", "lake", "viewpoint"],
  hiking: ["peak", "protected_area", "volcano"],
  adventure: ["volcano", "peak"],
  relaxation: ["beach", "lake", "hot_spring"],
};

/** Place kinds worth discovering for these interests (none for e.g. nightlife). */
export function kindsForInterests(interests: string[]): PlaceKind[] {
  return Array.from(new Set(interests.flatMap((i) => INTEREST_KINDS[i] ?? [])));
}
