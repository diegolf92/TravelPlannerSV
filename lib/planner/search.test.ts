// How a structured search intent drives catalog retrieval.
import assert from "node:assert/strict";
import test from "node:test";
import { getInterestMatches } from "../discover-destinations.ts";
import type { TravelerContext } from "@/types/travel";
import { distanceKm, findDestination, priceLevelOf, searchCatalog } from "./search.ts";
import { EMPTY_SEARCH, type DiscoverySearch } from "./types.ts";

const context: TravelerContext = {
  startingLocation: "",
  durationDays: 0,
  travelersCount: 1,
  interests: [],
  constraints: [],
  preferredLanguage: "en",
};

const search = (partial: Partial<DiscoverySearch>) => ({ ...EMPTY_SEARCH, ...partial });
const run = (partial: Partial<DiscoverySearch>, ctx: Partial<TravelerContext> = {}, excludeIds: string[] = []) =>
  searchCatalog({ search: search(partial), travelerContext: { ...context, ...ctx }, excludeIds });
const ids = (matches: ReturnType<typeof run>) => matches.map((m) => m.destination.id);

test("a different requested category returns a different, matching set", () => {
  const lakes = run({ interests: ["lakes"] });
  const nightlife = run({ interests: ["nightlife"] });
  assert.deepEqual(ids(lakes).slice(0, 2).sort(), ["lake-coatepeque", "lake-ilopango"], "curated lakes lead");
  assert.ok(lakes.every((m) => m.destination.tags.includes("lakes")));
  assert.ok(nightlife.every((m) => getInterestMatches(m.destination, ["nightlife"]).length > 0));
  assert.equal(ids(lakes).filter((id) => ids(nightlife).includes(id)).length, 0);
});

test("only genuinely matching places are returned — no filler", () => {
  for (const interest of ["lakes", "wellness", "waterfalls", "nightlife"] as const) {
    const results = run({ interests: [interest] });
    assert.ok(results.length > 0, interest);
    for (const m of results) {
      assert.ok(getInterestMatches(m.destination, [interest]).length > 0, `${m.destination.name} for ${interest}`);
    }
  }
  // Nightlife has no discoverable "stable place" kind, so only curated nightlife places exist.
  assert.ok(run({ interests: ["nightlife"] }).every((m) => m.destination.provenance === "curated"));
});

test("discovered places widen coverage across the country (beyond the curated catalog)", () => {
  const waterfalls = run({ interests: ["waterfalls"] });
  assert.ok(waterfalls.some((m) => m.destination.provenance === "discovered"));
  const departments = new Set(waterfalls.map((m) => m.destination.department));
  assert.ok(departments.size >= 3, `results spread over ${[...departments].join(", ")}`);
  const east = run({ interests: ["lakes"], areas: ["east"] });
  assert.ok(east.length > 0, "eastern El Salvador now has results");
  for (const m of east) {
    assert.equal(m.destination.area, "east");
    assert.equal(m.destination.provenance, "discovered");
    assert.match(m.destination.source!.url, /^https:\/\/www\.(openstreetmap|wikidata)\.org\//);
  }
});

test("multiple interests: places matching several rank first and each interest is represented", () => {
  const results = run({ interests: ["beaches", "nightlife"] });
  assert.equal(results[0].destination.id, "el-tunco", "beach + nightlife ranks first");
  const covered = (interest: string) =>
    results.some((m) => getInterestMatches(m.destination, [interest]).length > 0);
  assert.ok(covered("beaches") && covered("nightlife"));
});

test("exclusions remove matching places (search-level and standing avoid list)", () => {
  const history = run({ interests: ["history", "culture"], excludeInterests: ["museums"] });
  for (const m of history) {
    assert.equal(getInterestMatches(m.destination, ["museums"]).length, 0, `${m.destination.name} has museums`);
  }
  const avoided = run({ interests: ["beaches"] }, { avoidInterests: ["nightlife"] });
  assert.ok(!ids(avoided).includes("el-tunco"));
  assert.ok(ids(avoided).includes("el-zonte"));
});

test("approved/passed places and explicitly excluded ids are never returned", () => {
  const results = run({ interests: ["beaches"], excludeDestinationIds: ["el-zonte"] }, {}, ["el-tunco"]);
  assert.ok(!ids(results).includes("el-tunco") && !ids(results).includes("el-zonte"));
  assert.equal(results[0].destination.id, "playa-el-sunzal", "the remaining curated beach leads");
  assert.ok(results.every((m) => m.destination.tags.includes("beaches")));
});

test("area restricts results: waterfalls near the coast", () => {
  const coast = run({ interests: ["waterfalls"], areas: ["coast"] });
  assert.equal(coast[0].destination.id, "cascadas-de-tamanique");
  assert.ok(coast.every((m) => m.destination.area === "coast" && m.destination.tags.includes("waterfalls")));
});

test("nearby: only places within the radius of the anchor, closest first, anchor excluded", () => {
  const results = run({ nearDestinationId: "el-tunco" });
  const tunco = findDestination("el-tunco")!;
  assert.ok(results.length > 0);
  assert.ok(!ids(results).includes("el-tunco"));
  for (const m of results) assert.ok(distanceKm(tunco, m.destination)! <= 40);
  assert.ok(!ids(results).includes("santa-ana-volcano"), "Santa Ana is ~50 km away");
  assert.match(results[0].reason, /km from El Tunco Beach \(straight line\)/);
});

test("quieter: lively places are excluded and quiet ones preferred", () => {
  const results = run({ interests: ["beaches"], vibe: "quiet" });
  assert.ok(!ids(results).includes("el-tunco"));
  assert.equal(results[0].destination.id, "el-zonte");
});

test("cheaper: only places with a known low cost estimate", () => {
  const results = run({ maxPriceLevel: "low" });
  assert.ok(results.length > 0);
  for (const m of results) assert.equal(priceLevelOf(m.destination), "low", m.destination.name);
});

test("no matches → empty, and no criteria → empty (the caller decides on a starter set)", () => {
  // Surf spots exist only on the coast, so "surfing in the north" has no honest answer.
  assert.deepEqual(run({ interests: ["surfing"], areas: ["north"] }), []);
  assert.deepEqual(run({}), []);
});

test("reasons are built from catalog data", () => {
  const [first] = run({ interests: ["waterfalls"], areas: ["coast"] });
  assert.equal(first.reason, "Matches waterfalls · on the Pacific coast");
});
