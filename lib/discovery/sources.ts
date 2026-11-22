// Fetchers for the authoritative place sources. Server-side / scripts only.
import type { DestinationArea } from "@/types/travel";
import { AREA_BBOX } from "./geo";
import { PLACE_KINDS, type PlaceKind } from "./kinds";
import type { OsmElement, WikidataBinding } from "./normalize";

export const OVERPASS_URL = "https://overpass-api.de/api/interpreter";
/**
 * Public Overpass instances serving the same OpenStreetMap data, tried in
 * order: the main server is often overloaded (HTTP 502/504/429).
 */
export const OVERPASS_ENDPOINTS = [OVERPASS_URL, "https://overpass.kumi.systems/api/interpreter"];
export const WIKIDATA_SPARQL_URL = "https://query.wikidata.org/sparql";
/** Both services ask clients to identify themselves; generic, no personal data. */
export const SOURCE_USER_AGENT = "KAI-travel-planner/0.1 (El Salvador trip-planning prototype)";

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export type DiscoveryScope =
  | { type: "country" }
  | { type: "areas"; areas: DestinationArea[] }
  | { type: "around"; lat: number; lng: number; radiusKm: number };

export class SourceError extends Error {
  readonly source: "openstreetmap" | "wikidata";
  constructor(source: "openstreetmap" | "wikidata", message: string) {
    super(message);
    this.name = "SourceError";
    this.source = source;
  }
}

function scopeFilters(scope: DiscoveryScope): string[] {
  if (scope.type === "country") return ["(area.sv)"];
  if (scope.type === "around") return [`(around:${Math.round(scope.radiusKm * 1000)},${scope.lat},${scope.lng})`];
  return scope.areas.map((area) => {
    const b = AREA_BBOX[area];
    return `(${b.south},${b.west},${b.north},${b.east})`;
  });
}

/** Overpass QL for named places of these kinds within the scope. */
export function buildOverpassQuery(kinds: PlaceKind[], scope: DiscoveryScope, timeoutSec = 25): string {
  const selectors = kinds.flatMap((k) => PLACE_KINDS[k].osm);
  const filters = scopeFilters(scope);
  const statements = selectors.flatMap((s) => filters.map((f) => `${s}["name"]${f};`));
  const areaDecl = scope.type === "country" ? `area["ISO3166-1"="SV"][admin_level=2]->.sv;` : "";
  return `[out:json][timeout:${timeoutSec}];${areaDecl}(${statements.join("")});out center tags;`;
}

async function withTimeout<T>(ms: number, run: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await run(controller.signal);
  } finally {
    clearTimeout(timer);
  }
}

async function fetchOverpassFrom(endpoint: string, query: string, fetchImpl: FetchLike, timeoutMs: number): Promise<OsmElement[]> {
  return withTimeout(timeoutMs, async (signal) => {
    let res: Response;
    try {
      res = await fetchImpl(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": SOURCE_USER_AGENT },
        body: `data=${encodeURIComponent(query)}`,
        signal,
      });
    } catch (error) {
      throw new SourceError("openstreetmap", signal.aborted ? "timed out" : String(error));
    }
    if (!res.ok) throw new SourceError("openstreetmap", `HTTP ${res.status}`);
    const json = (await res.json().catch(() => null)) as { elements?: OsmElement[]; remark?: string } | null;
    if (!json || !Array.isArray(json.elements)) throw new SourceError("openstreetmap", "unexpected response");
    // Overpass reports server-side timeouts/limits in "remark" with a partial result.
    if (json.remark && /runtime error|timed out|out of memory/i.test(json.remark)) {
      throw new SourceError("openstreetmap", `incomplete result: ${json.remark.slice(0, 120)}`);
    }
    return json.elements;
  });
}

/** Runs an Overpass query, falling back to the next public instance if one fails. */
export async function fetchOverpass(query: string, fetchImpl: FetchLike = fetch, timeoutMs = 30_000): Promise<OsmElement[]> {
  const errors: string[] = [];
  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      return await fetchOverpassFrom(endpoint, query, fetchImpl, timeoutMs);
    } catch (error) {
      errors.push(`${new URL(endpoint).host}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  throw new SourceError("openstreetmap", errors.join("; "));
}

/** SPARQL for items in El Salvador (P17 = Q792) of these kinds, with coordinates, not dissolved. */
export function buildWikidataQuery(kinds: PlaceKind[]): string | undefined {
  const classes = kinds.flatMap((k) => PLACE_KINDS[k].wikidata);
  if (classes.length === 0) return undefined;
  return `SELECT ?item ?itemLabel ?itemDescription ?coord ?class ?links WHERE {
  VALUES ?class { ${classes.map((q) => `wd:${q}`).join(" ")} }
  ?item wdt:P31/wdt:P279* ?class ;
        wdt:P17 wd:Q792 ;
        wdt:P625 ?coord ;
        wikibase:sitelinks ?links .
  FILTER NOT EXISTS { ?item wdt:P576 ?dissolved }
  FILTER NOT EXISTS { ?item wdt:P3999 ?closed }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "es,en". }
}
LIMIT 600`;
}

export async function fetchWikidata(query: string, fetchImpl: FetchLike = fetch, timeoutMs = 30_000): Promise<WikidataBinding[]> {
  return withTimeout(timeoutMs, async (signal) => {
    let res: Response;
    try {
      res = await fetchImpl(`${WIKIDATA_SPARQL_URL}?format=json&query=${encodeURIComponent(query)}`, {
        headers: { Accept: "application/sparql-results+json", "User-Agent": SOURCE_USER_AGENT },
        signal,
      });
    } catch (error) {
      throw new SourceError("wikidata", signal.aborted ? "timed out" : String(error));
    }
    if (!res.ok) throw new SourceError("wikidata", `HTTP ${res.status}`);
    const json = (await res.json().catch(() => null)) as { results?: { bindings?: WikidataBinding[] } } | null;
    const bindings = json?.results?.bindings;
    if (!Array.isArray(bindings)) throw new SourceError("wikidata", "unexpected response");
    return bindings;
  });
}
