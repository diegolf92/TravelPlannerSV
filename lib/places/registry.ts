import { destinationCatalog } from "@/lib/destination-catalog";
import { nearestDepartment } from "@/lib/discovery/geo";
import { PLACE_KINDS, type PlaceKind } from "@/lib/discovery/kinds";
import { isRecognizableViewpoint, isSamePlace } from "@/lib/discovery/normalize";
import type { Destination } from "@/types/travel";
import { importedPlaces as importedData } from "./discovered-data";

/**
 * Discovered places get their categories, tags and typical visit length from
 * their kind (lib/discovery/kinds.ts) at load time, so the mapping can be
 * corrected without re-running the import.
 */
function withKindMetadata(place: Destination): Destination {
  const def = place.kind ? PLACE_KINDS[place.kind as PlaceKind] : undefined;
  if (place.provenance !== "discovered" || !def) return place;
  return {
    ...place,
    categories: [...def.categories],
    tags: [...def.tags],
    estimatedVisitDuration: def.visit.label,
    estimatedVisitDays: def.visit.days,
  };
}

// Quality rules added after an import also apply to its data (no re-import needed).
const importedPlaces = importedData
  .filter((p) => p.kind !== "viewpoint" || isRecognizableViewpoint(p.name, p.notability ?? 0))
  .map(withKindMetadata);

// Every place KAI can recommend, in three layers:
// 1. curated   — hand-written catalog with local tips (lib/destination-catalog.ts)
// 2. imported  — verified places from OpenStreetMap/Wikidata (Phase 1 import)
// 3. session   — verified places found by live discovery during this trip
//                (persisted with the session; provided by the travel store)

const curated: Destination[] = destinationCatalog.map((d) => ({
  ...d,
  provenance: "curated",
  department:
    d.department ??
    (d.latitude !== undefined && d.longitude !== undefined ? nearestDepartment(d.latitude, d.longitude) : undefined),
}));

let sessionPlacesProvider: () => Destination[] = () => [];
const sessionPlaces = () => sessionPlacesProvider().map(withKindMetadata);

/** Lets the client expose places discovered live in this session (kept in the travel store). */
export function setSessionPlacesProvider(provider: () => Destination[]) {
  sessionPlacesProvider = provider;
}

export function curatedPlaces(): Destination[] {
  return curated;
}

/** All recommendable places, curated first, without duplicates. */
export function getAllPlaces(): Destination[] {
  const session = sessionPlaces();
  if (session.length === 0) return [...curated, ...importedPlaces];
  const ids = new Set<string>();
  const all: Destination[] = [];
  for (const place of [...curated, ...importedPlaces, ...session]) {
    if (ids.has(place.id)) continue;
    ids.add(place.id);
    all.push(place);
  }
  return all;
}

export function findPlace(id: string | undefined): Destination | undefined {
  if (!id) return undefined;
  return (
    curated.find((d) => d.id === id) ??
    importedPlaces.find((d) => d.id === id) ??
    sessionPlaces().find((d) => d.id === id)
  );
}

/** Places from a live discovery that KAI doesn't already have (by id or as the same real place). */
export function newPlacesOnly(candidates: Destination[]): Destination[] {
  const all = getAllPlaces();
  return candidates.filter((c) => !all.some((p) => p.id === c.id || isSamePlace(p, c)));
}

export const REGISTRY_STATS = {
  curated: curated.length,
  imported: importedPlaces.length,
};
