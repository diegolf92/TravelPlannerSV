// The validator is the boundary between model output and the app.
import assert from "node:assert/strict";
import test from "node:test";
import { modelOutput } from "./testing.ts";
import { extractJsonObject, parsePlannerResponse } from "./validate.ts";

test("extracts JSON from bare, fenced and reasoning-prefixed output", () => {
  assert.equal(extractJsonObject('{"a":1}'), '{"a":1}');
  assert.equal(extractJsonObject('Here you go:\n```json\n{"a":1}\n```'), '{"a":1}');
  assert.equal(extractJsonObject('<think>{"draft":true}</think>\n{"a":2}'), '{"a":2}');
  assert.equal(extractJsonObject("no json here"), undefined);
});

test("rejects output with no JSON, invalid JSON, or no reply", () => {
  assert.equal(parsePlannerResponse("sorry, I can't").ok, false);
  assert.equal(parsePlannerResponse("{ not json }").ok, false);
  assert.equal(parsePlannerResponse(JSON.stringify({ search: { mode: "new" } })).ok, false);
});

test("drops destinations that are not in the catalog and reports them", () => {
  const parsed = parsePlannerResponse(
    modelOutput({
      search: { mode: "new", interests: ["nightlife"], excludeDestinationIds: ["made-up-bay"], areas: [] },
      picks: [
        { id: "zona-rosa", reason: "Main nightlife district" },
        { id: "atlantis-beach-club", reason: "Invented" },
      ],
      itinerary: { action: "add", destinationIds: ["el-tunco", "ghost-town"] },
    }),
  );
  assert.ok(parsed.ok);
  if (!parsed.ok) return;
  assert.deepEqual(parsed.response.picks.map((p) => p.id), ["zona-rosa"]);
  assert.deepEqual(parsed.response.itinerary.destinationIds, ["el-tunco"]);
  assert.deepEqual(parsed.response.search.excludeDestinationIds, []);
  assert.deepEqual(parsed.droppedIds.sort(), ["atlantis-beach-club", "ghost-town", "made-up-bay"]);
});

test("keeps only known vocabulary and valid values", () => {
  const parsed = parsePlannerResponse(
    modelOutput({
      preferences: { addInterests: ["Beaches", "skydiving"], removeInterests: [], avoid: ["museums", "aliens"], unavoid: [] },
      search: { mode: "teleport", interests: ["lakes", "unicorns"], excludeInterests: [], excludeDestinationIds: [], areas: ["coast", "mars"], vibe: "rowdy" },
      context: { durationDays: -3, budgetUsd: 900, startingLocation: "  Toronto  " },
    }),
  );
  assert.ok(parsed.ok);
  if (!parsed.ok) return;
  const r = parsed.response;
  assert.deepEqual(r.preferences.addInterests, ["beaches"]);
  assert.deepEqual(r.preferences.avoid, ["museums"]);
  assert.equal(r.search.mode, "keep", "unknown modes fall back to not changing the search");
  assert.deepEqual(r.search.interests, ["lakes"]);
  assert.deepEqual(r.search.areas, ["coast"]);
  assert.equal(r.search.vibe, undefined);
  assert.equal(r.context.durationDays, undefined, "invalid numbers are ignored");
  assert.equal(r.context.budgetUsd, 900);
  assert.equal(r.context.startingLocation, "Toronto");
});

test("null context fields mean unchanged; only an explicit 'clear' removes a detail", () => {
  // As seen from the live model: nulls for fields the traveler never mentioned.
  const stray = parsePlannerResponse(
    modelOutput({ context: { startingLocation: "Toronto", budgetUsd: null, travelDates: null, durationDays: 5 } }),
  );
  assert.ok(stray.ok);
  if (!stray.ok) return;
  assert.deepEqual(stray.response.context, { startingLocation: "Toronto", durationDays: 5 });

  const cleared = parsePlannerResponse(modelOutput({ context: { clear: ["budgetUsd", "notAField"] } }));
  assert.ok(cleared.ok);
  if (!cleared.ok) return;
  assert.deepEqual(cleared.response.context, { budgetUsd: null });
});
