import type { Destination } from "@/types/travel";
import { areaFor, haversineKm, insideElSalvador, nearestDepartment } from "./geo";
import { PLACE_KINDS, type PlaceKind } from "./kinds";

/** A place as found in a source, before verification. */
export type RawCandidate = {
  provider: "openstreetmap" | "wikidata";
  /** "node/123", "way/456", "relation/7" or "Q123". */
  sourceId: string;
  name: string;
  lat: number;
  lng: number;
  kind: PlaceKind;
  /** Short text written in the source itself (OSM description / Wikidata description). */
  sourceDescription?: string;
  elevationM?: number;
  /** Wikidata id the record links to, for de-duplication across sources. */
  wikidataId?: string;
  /** How well-documented the place is (links to Wikidata/Wikipedia, etc.). */
  notability: number;
  /** OSM lifecycle tags, if any (disused/abandoned). */
  inactive?: boolean;
};

export type VerifiedPlace = Destination & { provenance: "discovered"; notability: number; wikidataId?: string };

// Names that are only a generic word ("Mirador", "Playa") don't identify a place.
const GENERIC_WORDS = new Set([
  "mirador", "viewpoint", "playa", "beach", "cascada", "catarata", "salto", "waterfall", "volcan", "volcano",
  "lago", "laguna", "lake", "cerro", "peak", "museo", "museum", "parque", "park", "sitio", "ruinas", "poza",
  "termales", "aguas", "calientes", "reserva", "el", "la", "los", "las", "de", "del",
]);

export function normalizeName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** The distinctive part of a name: "Lago de Coatepeque" and "Lake Coatepeque" → "coatepeque". */
export function coreName(name: string): string {
  return normalizeName(name)
    .split(" ")
    .filter((w) => w && !GENERIC_WORDS.has(w) && !["national", "nacional", "natural", "area", "of", "the"].includes(w))
    .join(" ");
}

// ── OpenStreetMap ──────────────────────────────────────────────────────────

export type OsmElement = {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

/** Which kind of place an OSM element is, from its tags (most specific first). */
export function classifyOsm(tags: Record<string, string>): PlaceKind | undefined {
  if (tags.natural === "waterfall" || tags.waterway === "waterfall") return "waterfall";
  if (tags.natural === "volcano") return "volcano";
  if (tags.natural === "hot_spring") return "hot_spring";
  if (tags.historic === "archaeological_site") return "archaeological_site";
  if (tags.tourism === "museum") return "museum";
  if (tags.natural === "beach") return "beach";
  if (tags.tourism === "viewpoint") return "viewpoint";
  if (tags.natural === "water" && /^(lake|lagoon|reservoir)$/.test(tags.water ?? "")) return "lake";
  if (tags.boundary === "protected_area" || tags.boundary === "national_park" || tags.leisure === "nature_reserve") {
    return "protected_area";
  }
  if (tags.natural === "peak") return "peak";
  if (tags.place === "town") return "town";
  return undefined;
}

export function fromOsm(element: OsmElement): RawCandidate | undefined {
  const tags = element.tags ?? {};
  const kind = classifyOsm(tags);
  const lat = element.lat ?? element.center?.lat;
  const lng = element.lon ?? element.center?.lon;
  const name = (tags.name ?? tags["name:es"] ?? tags["name:en"] ?? "").trim();
  if (!kind || lat === undefined || lng === undefined || !name) return undefined;

  const elevation = Number.parseFloat((tags.ele ?? "").replace(",", "."));
  const inactive =
    Object.keys(tags).some((k) => k.startsWith("disused:") || k.startsWith("abandoned:") || k.startsWith("was:")) ||
    tags.disused === "yes" ||
    tags.abandoned === "yes";

  return {
    provider: "openstreetmap",
    sourceId: `${element.type}/${element.id}`,
    name,
    lat,
    lng,
    kind,
    sourceDescription: tags.description?.trim() || undefined,
    elevationM: Number.isFinite(elevation) ? Math.round(elevation) : undefined,
    wikidataId: /^Q\d+$/.test(tags.wikidata ?? "") ? tags.wikidata : undefined,
    notability:
      (tags.wikidata ? 3 : 0) +
      (tags.wikipedia ? 3 : 0) +
      (tags.tourism ? 1 : 0) +
      (tags.description ? 1 : 0) +
      (tags.website || tags["contact:website"] ? 1 : 0),
    inactive,
  };
}

// ── Wikidata ───────────────────────────────────────────────────────────────

export type WikidataBinding = Record<string, { value: string } | undefined>;

const WIKIDATA_CLASS_KIND: Record<string, PlaceKind> = Object.fromEntries(
  (Object.entries(PLACE_KINDS) as [PlaceKind, (typeof PLACE_KINDS)[PlaceKind]][]).flatMap(([kind, def]) =>
    def.wikidata.map((q) => [q, kind]),
  ),
);

export function fromWikidata(binding: WikidataBinding): RawCandidate | undefined {
  const qid = binding.item?.value.split("/").pop();
  const classId = binding.class?.value.split("/").pop();
  const name = binding.itemLabel?.value?.trim();
  const point = binding.coord?.value.match(/Point\(([-\d.]+) ([-\d.]+)\)/);
  const kind = classId ? WIKIDATA_CLASS_KIND[classId] : undefined;
  if (!qid || !kind || !name || name === qid || !point) return undefined;
  const links = Number(binding.links?.value ?? 0);
  return {
    provider: "wikidata",
    sourceId: qid,
    name,
    lat: Number(point[2]),
    lng: Number(point[1]),
    kind,
    sourceDescription: binding.itemDescription?.value?.trim() || undefined,
    wikidataId: qid,
    notability: 2 + Math.min(Number.isFinite(links) ? links : 0, 6),
  };
}

// ── Verification ───────────────────────────────────────────────────────────

/**
 * A viewpoint is worth showing if its name says so ("Mirador…", "Vista…") or it's
 * documented beyond the bare tag (the tourism=viewpoint tag alone scores 1).
 */
export function isRecognizableViewpoint(name: string, notability: number): boolean {
  return notability >= 2 || /mirador|vista|view|lookout|panor|balc[oó]n/i.test(name);
}

export type Rejection = { candidate: RawCandidate; reason: string };

/** Why a candidate can't be presented, or undefined if it passes. */
export function verificationProblem(candidate: RawCandidate): string | undefined {
  if (!insideElSalvador(candidate.lat, candidate.lng)) return "outside El Salvador";
  if (candidate.inactive) return "marked disused or abandoned in the source";
  if (candidate.name.length < 3 || !coreName(candidate.name)) return "name is too generic to identify the place";
  if (
    candidate.kind === "viewpoint" &&
    !isRecognizableViewpoint(candidate.name, candidate.notability)
  ) {
    return "undocumented viewpoint whose name doesn't identify it as one";
  }
  if (candidate.kind === "peak" && (candidate.elevationM ?? 0) < 900 && candidate.notability < 3) {
    return "minor peak (under 900 m and not documented elsewhere)";
  }
  return undefined;
}

function sourceUrl(provider: RawCandidate["provider"], sourceId: string): string {
  return provider === "openstreetmap"
    ? `https://www.openstreetmap.org/${sourceId}`
    : `https://www.wikidata.org/wiki/${sourceId}`;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * Turns a verified candidate into a destination using only the source's data:
 * kind, coordinates, elevation and the source's own description. Fields the
 * source doesn't provide (cost, vibe, tips) stay empty; visit length is the
 * typical length for that kind of place, labelled as such.
 */
export function toDestination(candidate: RawCandidate, checkedAt: string): VerifiedPlace {
  const def = PLACE_KINDS[candidate.kind];
  const department = nearestDepartment(candidate.lat, candidate.lng);
  const facts = [`${def.label} in ${department} department (approximate location from coordinates).`];
  if (candidate.elevationM && candidate.elevationM > 0) facts.push(`About ${candidate.elevationM.toLocaleString("en-US")} m above sea level.`);
  if (candidate.sourceDescription && candidate.sourceDescription.length <= 220) {
    facts.push(`${candidate.provider === "wikidata" ? "Wikidata" : "OpenStreetMap"}: “${capitalize(candidate.sourceDescription)}”.`);
  }

  return {
    id: `${candidate.provider === "wikidata" ? "wd" : "osm"}-${candidate.sourceId.replace("/", "-")}`,
    name: candidate.name,
    location: department,
    description: facts.join(" "),
    categories: [...def.categories],
    tags: [...def.tags],
    area: areaFor(candidate.lat, candidate.lng, department, candidate.kind === "beach"),
    estimatedVisitDuration: def.visit.label,
    estimatedVisitDays: def.visit.days,
    latitude: Number(candidate.lat.toFixed(5)),
    longitude: Number(candidate.lng.toFixed(5)),
    provenance: "discovered",
    department,
    kind: candidate.kind,
    source: {
      provider: candidate.provider,
      id: candidate.sourceId,
      url: sourceUrl(candidate.provider, candidate.sourceId),
      checkedAt,
    },
    notability: candidate.notability,
    wikidataId: candidate.wikidataId,
  };
}

/** True when two places are the same real place (shared Wikidata id, or same core name within 3 km). */
export function isSamePlace(
  a: { name: string; latitude?: number; longitude?: number; wikidataId?: string },
  b: { name: string; latitude?: number; longitude?: number; wikidataId?: string },
): boolean {
  if (a.wikidataId && b.wikidataId && a.wikidataId === b.wikidataId) return true;
  if (a.latitude === undefined || a.longitude === undefined || b.latitude === undefined || b.longitude === undefined) {
    return false;
  }
  const ca = coreName(a.name);
  const cb = coreName(b.name);
  if (!ca || !cb) return false;
  const similar = ca === cb || ca.includes(cb) || cb.includes(ca);
  return similar && haversineKm(a.latitude, a.longitude, b.latitude, b.longitude) <= 3;
}

/**
 * Verifies candidates, structures them, and removes duplicates — both among
 * themselves (OSM vs Wikidata) and against places KAI already knows.
 */
export function verifyAndStructure(
  candidates: RawCandidate[],
  known: { name: string; latitude?: number; longitude?: number; wikidataId?: string }[],
  checkedAt: string,
): { places: VerifiedPlace[]; rejected: Rejection[] } {
  const rejected: Rejection[] = [];
  const places: VerifiedPlace[] = [];
  // Better-documented records first, so they win de-duplication.
  const ordered = [...candidates].sort((a, b) => b.notability - a.notability);
  for (const candidate of ordered) {
    const problem = verificationProblem(candidate);
    if (problem) {
      rejected.push({ candidate, reason: problem });
      continue;
    }
    const place = toDestination(candidate, checkedAt);
    if (known.some((k) => isSamePlace(k, place))) {
      rejected.push({ candidate, reason: "already known to KAI" });
      continue;
    }
    if (places.some((p) => isSamePlace(p, place))) {
      rejected.push({ candidate, reason: "duplicate of another source record" });
      continue;
    }
    places.push(place);
  }
  return { places, rejected };
}
