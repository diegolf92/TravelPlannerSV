// Discovery pipeline: source parsing, verification, structuring, de-duplication,
// diverse ranking, the live route and the client's gap-triggered discovery.
// External services are mocked; nothing here calls OpenStreetMap or Wikidata.
import "../planner/testing.ts"; // installs localStorage before the store loads

import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { POST as discoverRoute } from "../../app/api/discover/route.ts";
import { discoverMoreIfThin, shouldDiscoverMore } from "../../stores/planning-actions.ts";
import { useTravelStore } from "../../stores/travel-store.ts";
import { findPlace, getAllPlaces, REGISTRY_STATS } from "../places/registry.ts";
import { importedPlaces } from "../places/discovered-data.ts";
import { DiscoveryUnavailableError, discoverPlaces, rankDiverse } from "./discover.ts";
import { DEPARTMENTS, insideElSalvador } from "./geo.ts";
import { kindsForInterests } from "./kinds.ts";
import { fromOsm, fromWikidata, verifyAndStructure, type OsmElement, type RawCandidate } from "./normalize.ts";
import { buildOverpassQuery, type FetchLike } from "./sources.ts";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});
beforeEach(() => {
  useTravelStore.getState().clearSession();
  console.warn = () => {};
  console.error = () => {};
});

const osm = (id: number, tags: Record<string, string>, lat = 13.75, lon = -88.1): OsmElement => ({
  type: "node",
  id,
  lat,
  lon,
  tags,
});

/** Fake Overpass + Wikidata: routes by URL; a number = HTTP error status. */
function fakeSources(overpass: OsmElement[] | number, wikidata: unknown[] | number): FetchLike {
  return async (url: string) => {
    if (url.includes("wikidata")) {
      return typeof wikidata === "number"
        ? new Response("error", { status: wikidata })
        : Response.json({ results: { bindings: wikidata } });
    }
    return typeof overpass === "number"
      ? new Response("error", { status: overpass })
      : Response.json({ elements: overpass });
  };
}

// ── Parsing & verification ─────────────────────────────────────────────────

test("OSM elements are classified by their tags; unnamed or unknown ones are ignored", () => {
  assert.equal(fromOsm(osm(1, { natural: "waterfall", name: "Salto de Malacatiupán" }))?.kind, "waterfall");
  assert.equal(fromOsm(osm(2, { historic: "archaeological_site", name: "Quelepa" }))?.kind, "archaeological_site");
  assert.equal(fromOsm(osm(3, { natural: "waterfall" })), undefined, "no name");
  assert.equal(fromOsm(osm(4, { amenity: "bar", name: "Some Bar" })), undefined, "not a stable place kind");
});

test("verification rejects places that can't be trusted or identified", () => {
  const candidates = [
    fromOsm(osm(10, { natural: "waterfall", name: "Cascada" })), // generic name
    fromOsm(osm(11, { natural: "waterfall", name: "Salto Lejano" }, 15.5, -88.1)), // outside El Salvador
    fromOsm(osm(12, { natural: "beach", name: "Playa Vieja", "disused:tourism": "yes" })), // disused
    fromOsm(osm(13, { natural: "peak", name: "Cerrito", ele: "420" })), // minor peak
    fromOsm(osm(14, { tourism: "viewpoint", name: "Peña chica" })), // undocumented, not named as a viewpoint
    fromOsm(osm(15, { tourism: "viewpoint", name: "Mirador El Pital" })), // OK
  ].filter((c): c is RawCandidate => Boolean(c));
  const { places, rejected } = verifyAndStructure(candidates, [], "2026-11-22");
  assert.deepEqual(places.map((p) => p.name), ["Mirador El Pital"]);
  assert.deepEqual(
    rejected.map((r) => r.reason).sort(),
    [
      "marked disused or abandoned in the source",
      "minor peak (under 900 m and not documented elsewhere)",
      "name is too generic to identify the place",
      "outside El Salvador",
      "undocumented viewpoint whose name doesn't identify it as one",
    ].sort(),
  );
});

test("structured places contain only source facts and link their source record", () => {
  const candidate = fromOsm(osm(42, { natural: "waterfall", name: "Salto El Escuco", ele: "720", wikidata: "Q1" }, 13.73, -89.73))!;
  const [place] = verifyAndStructure([candidate], [], "2026-11-22").places;
  assert.equal(place.provenance, "discovered");
  assert.equal(place.source!.url, "https://www.openstreetmap.org/node/42");
  assert.equal(place.source!.checkedAt, "2026-11-22");
  assert.equal(place.estimatedCost, undefined, "no price is invented");
  assert.equal(place.vibe, undefined, "no vibe is invented");
  assert.equal(place.practicalConsiderations, undefined);
  assert.match(place.description, /^Waterfall in \w+ department/);
  assert.match(place.description, /About 720 m above sea level/);
  assert.match(place.estimatedVisitDuration, /typical for a waterfall/);
});

test("duplicates are removed: against KAI's catalog and across OSM/Wikidata", () => {
  const osmLake = fromOsm(osm(7, { natural: "water", water: "lake", name: "Lago de Coatepeque" }, 13.866, -89.546))!;
  const curatedLake = { name: "Lake Coatepeque", latitude: 13.8644, longitude: -89.5469 };
  assert.equal(verifyAndStructure([osmLake], [curatedLake], "x").places.length, 0, "already in the catalog");

  const a = fromOsm(osm(8, { natural: "water", water: "lake", name: "Laguna de Olomega", wikidata: "Q6477193" }, 13.31, -88.06))!;
  const b = fromWikidata({
    item: { value: "http://www.wikidata.org/entity/Q6477193" },
    itemLabel: { value: "Laguna de Olomega" },
    coord: { value: "Point(-88.06 13.31)" },
    class: { value: "http://www.wikidata.org/entity/Q23397" },
    links: { value: "4" },
  })!;
  assert.equal(verifyAndStructure([a, b], [], "x").places.length, 1, "same place in two sources");
});

test("only stable kinds are discovered (no bars or restaurants)", () => {
  assert.deepEqual(kindsForInterests(["nightlife"]), []);
  assert.deepEqual(kindsForInterests(["food"]), []);
  assert.deepEqual(kindsForInterests(["waterfalls"]), ["waterfall"]);
});

test("Overpass queries are scoped and require a name", () => {
  const q = buildOverpassQuery(["waterfall"], { type: "around", lat: 13.7, lng: -88.1, radiusKm: 25 });
  assert.match(q, /nwr\["natural"="waterfall"\]\["name"\]\(around:25000,13\.7,-88\.1\);/);
  assert.match(buildOverpassQuery(["beach"], { type: "country" }), /area\["ISO3166-1"="SV"\]/);
});

test("ranking spreads results across departments instead of clustering", () => {
  const places = verifyAndStructure(
    [
      ...[1, 2, 3, 4].map((i) => fromOsm(osm(100 + i, { natural: "waterfall", name: `Salto Oeste ${i}`, wikidata: "Q9" }, 13.9 + i * 0.001, -89.84))!),
      fromOsm(osm(200, { natural: "waterfall", name: "Salto Este" }, 13.7, -88.1))!,
      fromOsm(osm(300, { natural: "waterfall", name: "Salto Norte" }, 14.03, -88.93))!,
    ],
    [],
    "x",
  ).places;
  const top3 = rankDiverse(places, 3);
  assert.equal(new Set(top3.map((p) => p.department)).size, 3);
});

// ── discoverPlaces with mocked sources ─────────────────────────────────────

test("discovery tolerates one failing source and fails clearly when all do", async () => {
  const elements = [osm(1, { natural: "waterfall", name: "Salto de Malacatiupán" }, 13.95, -89.83)];
  const partial = await discoverPlaces(
    { kinds: ["waterfall"], scope: { type: "country" }, known: [] },
    fakeSources(elements, 503),
  );
  assert.equal(partial.places.length, 1);
  assert.equal(partial.failedSources[0].source, "wikidata");

  await assert.rejects(
    discoverPlaces({ kinds: ["waterfall"], scope: { type: "country" }, known: [] }, fakeSources(502, 502)),
    DiscoveryUnavailableError,
  );
});

// ── Imported layer (Phase 1) ───────────────────────────────────────────────

test("the imported layer is verified data covering all 14 departments", () => {
  assert.ok(REGISTRY_STATS.imported >= 100, `${REGISTRY_STATS.imported} imported places`);
  const departments = new Set(importedPlaces.map((p) => p.department));
  for (const d of DEPARTMENTS) assert.ok(departments.has(d), `${d} has places`);
  for (const p of importedPlaces) {
    assert.equal(p.provenance, "discovered");
    assert.ok(p.source?.url.startsWith("https://www."), `${p.name} links its source`);
    assert.ok(insideElSalvador(p.latitude!, p.longitude!), `${p.name} is inside El Salvador`);
    assert.equal(p.estimatedCost, undefined, `${p.name} has no invented price`);
  }
  // Every place is unique by id across the whole registry.
  const ids = getAllPlaces().map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length);
});

// ── Live discovery (Phase 2) ───────────────────────────────────────────────

test("live route: verifies source results, rejects requests with nothing to discover", async () => {
  globalThis.fetch = fakeSources(
    [osm(9001, { natural: "hot_spring", name: "Ausol de Ahuachapán" }, 13.93, -89.83)],
    [],
  ) as typeof fetch;
  const ok = await discoverRoute(
    new Request("http://kai.test/api/discover", { method: "POST", body: JSON.stringify({ interests: ["wellness"], areas: ["west"] }) }),
  );
  const body = await ok.json();
  assert.equal(ok.status, 200);
  assert.deepEqual(body.places.map((p: { name: string }) => p.name), ["Ausol de Ahuachapán"]);
  assert.equal(body.places[0].source.url, "https://www.openstreetmap.org/node/9001");

  const bad = await discoverRoute(
    new Request("http://kai.test/api/discover", { method: "POST", body: JSON.stringify({ interests: ["nightlife"] }) }),
  );
  assert.equal(bad.status, 400);
});

test("thin AI results trigger live discovery; new places are added, saved and searchable", async () => {
  const state = useTravelStore.getState();
  state.setActiveSearch({ interests: ["wellness"], excludeInterests: [], excludeDestinationIds: [], areas: [], summary: "Hot springs" });
  state.showSuggestions({ suggestions: [findPlace("termales-de-santa-teresa")!], reasons: {}, source: "ai" });
  assert.ok(shouldDiscoverMore());

  const discovered = {
    id: "osm-node-777",
    name: "Termales de Alicante",
    location: "Ahuachapán",
    description: "Hot spring in Ahuachapán department (approximate location from coordinates).",
    categories: ["wellness", "nature"],
    tags: ["wellness", "relaxation", "nature"],
    area: "west",
    estimatedVisitDuration: "Half-day (typical for hot springs)",
    estimatedVisitDays: 0.5,
    latitude: 13.88,
    longitude: -89.95,
    provenance: "discovered",
    department: "Ahuachapán",
    kind: "hot_spring",
    source: { provider: "openstreetmap", id: "node/777", url: "https://www.openstreetmap.org/node/777", checkedAt: "2026-11-22" },
  };
  const note = await discoverMoreIfThin((async () => Response.json({ places: [discovered] })) as typeof fetch);
  assert.match(note!, /added 1 verified place from OpenStreetMap\/Wikidata/);
  const shown = useTravelStore.getState().suggestedDestinations.map((d) => d.id);
  assert.deepEqual(shown, ["termales-de-santa-teresa", "osm-node-777"]);
  assert.equal(findPlace("osm-node-777")?.name, "Termales de Alicante", "searchable via the registry");
  const saved = JSON.parse(localStorage.getItem("kai-travel-session")!).state;
  assert.equal(saved.discoveredPlaces[0].id, "osm-node-777", "persisted with the session");

  // Sources down → an honest note, suggestions unchanged.
  state.showSuggestions({ suggestions: [findPlace("termales-de-santa-teresa")!], reasons: {}, source: "ai" });
  const down = await discoverMoreIfThin((async () => Response.json({ error: "unavailable" }, { status: 503 })) as typeof fetch);
  assert.match(down!, /aren't reachable right now/);
  assert.deepEqual(useTravelStore.getState().suggestedDestinations.map((d) => d.id), ["termales-de-santa-teresa"]);
});
