import { DiscoveryUnavailableError, discoverPlaces } from "@/lib/discovery/discover";
import { kindsForInterests } from "@/lib/discovery/kinds";
import type { DiscoveryScope } from "@/lib/discovery/sources";
import { AREAS } from "@/lib/planner/types";
import { findPlace, getAllPlaces } from "@/lib/places/registry";
import type { Destination, DestinationArea } from "@/types/travel";

/**
 * POST /api/discover — live discovery (Phase 2): finds verified real places
 * in OpenStreetMap/Wikidata for the current search when KAI's own places
 * aren't enough. Body: { interests: string[], areas?: string[], nearDestinationId?: string }.
 *   200 { places }                    verified places, each linked to its source record
 *   400 { error: "bad_request" }       nothing discoverable in the request
 *   503 { error: "unavailable" }       every source failed
 */
const CACHE_TTL_MS = 60 * 60 * 1000;
const NEARBY_DISCOVERY_RADIUS_KM = 25;
const cache = new Map<string, { at: number; places: Destination[] }>();

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    interests?: unknown;
    areas?: unknown;
    nearDestinationId?: unknown;
  } | null;
  const interests = Array.isArray(body?.interests) ? body.interests.filter((i): i is string => typeof i === "string") : [];
  const areas = (Array.isArray(body?.areas) ? body.areas : []).filter((a): a is DestinationArea =>
    AREAS.includes(a as DestinationArea),
  );
  const kinds = kindsForInterests(interests);
  if (kinds.length === 0) return Response.json({ error: "bad_request" }, { status: 400 });

  const anchor = typeof body?.nearDestinationId === "string" ? findPlace(body.nearDestinationId) : undefined;
  const scope: DiscoveryScope =
    anchor?.latitude !== undefined && anchor.longitude !== undefined
      ? { type: "around", lat: anchor.latitude, lng: anchor.longitude, radiusKm: NEARBY_DISCOVERY_RADIUS_KM }
      : areas.length > 0
        ? { type: "areas", areas }
        : { type: "country" };

  const key = JSON.stringify({ kinds: [...kinds].sort(), scope, areas: [...areas].sort() });
  const cached = cache.get(key);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) return Response.json({ places: cached.places, cached: true });

  try {
    const { places, failedSources } = await discoverPlaces({
      kinds,
      scope,
      areas: scope.type === "areas" ? areas : undefined,
      known: getAllPlaces(),
      limit: 6,
    });
    const clean = places.map((place) => {
      const copy: Destination & { wikidataId?: string } = { ...place };
      delete copy.wikidataId;
      return copy as Destination;
    });
    cache.set(key, { at: Date.now(), places: clean });
    if (failedSources.length > 0) console.warn(`[discover] partial: ${failedSources.map((f) => `${f.source}: ${f.message}`).join("; ")}`);
    return Response.json({ places: clean });
  } catch (error) {
    console.error(`[discover] ${error instanceof DiscoveryUnavailableError ? error.message : String(error)}`);
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
}
