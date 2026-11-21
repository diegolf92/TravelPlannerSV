// Lightweight validation for the deterministic extractor — run with:
//   node --test lib/extract-travel-info.test.ts
// Uses Node's built-in test runner / assert module, so no extra dependency is needed.

import assert from "node:assert/strict";
import test from "node:test";
import { extractTravelInfo } from "./extract-travel-info.ts";

test("extracts a starting location from a 'flying from' lead-in", () => {
  const result = extractTravelInfo("I'm flying from Miami next month");
  assert.equal(result.contextUpdate.startingLocation, "Miami");
});

test("extracts a starting location from a bare 'from' lead-in", () => {
  const result = extractTravelInfo("I want to travel from Toronto for two weeks");
  assert.equal(result.contextUpdate.startingLocation, "Toronto");
});

test("does not mistake a 'from X to Y' date range for a starting location", () => {
  const result = extractTravelInfo("I want to travel from March 10 to March 15");
  assert.equal(result.contextUpdate.startingLocation, undefined);
  assert.deepEqual(result.contextUpdate.travelDates, {
    startDate: "March 10",
    endDate: "March 15",
  });
});

test("does not mistake an abbreviated month for a starting location", () => {
  const result = extractTravelInfo("from Dec. 1 to Dec. 7 I'll be exploring");
  assert.equal(result.contextUpdate.startingLocation, undefined);
});

test("still extracts duration in days and weeks", () => {
  assert.equal(extractTravelInfo("I have 5 days").contextUpdate.durationDays, 5);
  assert.equal(extractTravelInfo("about two weeks").contextUpdate.durationDays, 14);
});

test("still extracts a dollar budget", () => {
  const result = extractTravelInfo("my budget is around $800");
  assert.deepEqual(result.contextUpdate.budget, { amount: 800, currency: "USD" });
});

test("still extracts interests", () => {
  const result = extractTravelInfo("I love surfing and volcano hikes");
  assert.ok(result.newInterests.includes("surfing"));
  assert.ok(result.newInterests.includes("volcanoes"));
});
