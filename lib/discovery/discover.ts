import type { DestinationArea } from "@/types/travel";
import { haversineKm } from "./geo";
import type { PlaceKind } from "./kinds";
import {
  fromOsm,
  fromWikidata,
  verifyAndStructure,
  type RawCandidate,
  type Rejection,
  type VerifiedPlace,
} from "./normalize";
import {
  SourceError,
  buildOverpassQuery,
  buildWikidataQuery,
  fetchOverpass,
  fetchWikidata,
  type DiscoveryScope,
  type FetchLike,
} from "./sources";

export type DiscoveryRequest = {
  kinds: PlaceKind[];
  scope: DiscoveryScope;
  /** Places KAI already has (curated, imported, already discovered) — never returned again. */
  known: { name: string; latitude?: number; longitude?: number; wikidataId?: string }[];
  /** Only keep places in these areas (after classification); empty = any. */
  areas?: DestinationArea[];
  limit?: number;
  /** Skip Wikidata (e.g. to keep live requests fast). */
  overpassOnly?: boolean;
};

export type DiscoveryResult = {
  places: VerifiedPlace[];
  rejected: Rejection[];
  /** Sources that failed; discovery still returns what the others found. */
  failedSources: { source: string; message: string }[];
};

export class DiscoveryUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DiscoveryUnavailableError";
  }
}

/**
 * Picks results so they spread across departments and kinds: repeatedly
 * takes the best-documented remaining place, preferring departments and
 * kinds that haven't been used yet (or, for "nearby", the closest).
 */
export function rankDiverse(
  places: VerifiedPlace[],
  limit: number,
  near?: { lat: number; lng: number },
): VerifiedPlace[] {
  const remaining = [...places];
  const chosen: VerifiedPlace[] = [];
  while (chosen.length < limit && remaining.length > 0) {
    let bestIndex = 0;
    let bestScore = -Infinity;
    remaining.forEach((p, i) => {
      const sameDepartment = chosen.filter((c) => c.department === p.department).length;
      const sameKind = chosen.filter((c) => c.kind === p.kind).length;
      const proximity =
        near && p.latitude !== undefined && p.longitude !== undefined
          ? -haversineKm(near.lat, near.lng, p.latitude, p.longitude) / 5
          : 0;
      const score = p.notability + proximity - sameDepartment * 2 - sameKind * 1.5;
      if (score > bestScore) {
        bestScore = score;
        bestIndex = i;
      }
    });
    chosen.push(remaining.splice(bestIndex, 1)[0]);
  }
  return chosen;
}

/**
 * Finds real places of the requested kinds in OpenStreetMap and Wikidata,
 * verifies and structures them, removes anything KAI already knows, and
 * returns a diverse, ranked set. Never invents a place: everything returned
 * corresponds to a source record linked in `place.source`.
 */
export async function discoverPlaces(request: DiscoveryRequest, fetchImpl: FetchLike = fetch): Promise<DiscoveryResult> {
  const checkedAt = new Date().toISOString().slice(0, 10);
  const failedSources: DiscoveryResult["failedSources"] = [];
  const candidates: RawCandidate[] = [];
  if (request.kinds.length === 0) return { places: [], rejected: [], failedSources };

  const tasks: Promise<void>[] = [
    fetchOverpass(buildOverpassQuery(request.kinds, request.scope), fetchImpl).then((elements) => {
      for (const element of elements) {
        const candidate = fromOsm(element);
        if (candidate && request.kinds.includes(candidate.kind)) candidates.push(candidate);
      }
    }),
  ];
  const sparql = request.overpassOnly ? undefined : buildWikidataQuery(request.kinds);
  if (sparql) {
    tasks.push(
      fetchWikidata(sparql, fetchImpl).then((bindings) => {
        for (const binding of bindings) {
          const candidate = fromWikidata(binding);
          if (candidate && request.kinds.includes(candidate.kind)) candidates.push(candidate);
        }
      }),
    );
  }

  const settled = await Promise.allSettled(tasks);
  settled.forEach((outcome) => {
    if (outcome.status === "rejected") {
      const error = outcome.reason;
      failedSources.push({
        source: error instanceof SourceError ? error.source : "unknown",
        message: error instanceof Error ? error.message : String(error),
      });
    }
  });
  if (failedSources.length === settled.length) {
    throw new DiscoveryUnavailableError(failedSources.map((f) => `${f.source}: ${f.message}`).join("; "));
  }

  const { places, rejected } = verifyAndStructure(candidates, request.known, checkedAt);

  let scoped = places;
  if (request.areas && request.areas.length > 0) {
    scoped = places.filter((p) => p.area && request.areas!.includes(p.area));
  }
  if (request.scope.type === "around") {
    const { lat, lng, radiusKm } = request.scope;
    scoped = scoped.filter(
      (p) => p.latitude !== undefined && p.longitude !== undefined && haversineKm(lat, lng, p.latitude, p.longitude) <= radiusKm,
    );
  }

  const near = request.scope.type === "around" ? { lat: request.scope.lat, lng: request.scope.lng } : undefined;
  return { places: rankDiverse(scoped, request.limit ?? 8, near), rejected, failedSources };
}
