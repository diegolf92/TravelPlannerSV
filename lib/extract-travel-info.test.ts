// Lightweight validation for the deterministic extractor — run with:
//   node --test lib/extract-travel-info.test.ts
// Uses Node's built-in test runner / assert module, so no extra dependency is needed.

import assert from "node:assert/strict";
import test from "node:test";
import type { TravelerContext } from "@/types/travel";
import { extractTravelInfo, generateAssistantReply } from "./extract-travel-info.ts";

const baseContext: TravelerContext = {
  startingLocation: "",
  durationDays: 0,
  travelersCount: 1,
  interests: [],
  constraints: [],
  preferredLanguage: "en",
};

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

test("reply without refreshed suggestions keeps the original follow-up question", () => {
  const extraction = extractTravelInfo("I have 5 days");
  const reply = generateAssistantReply(extraction, { ...baseContext, durationDays: 5 });
  assert.match(reply, /a 5-day trip/);
  assert.match(reply, /Where will you be traveling from\?/);
  assert.doesNotMatch(reply, /updated your suggestions/);
});

test("reply mentions refreshed suggestions and still asks for missing info", () => {
  const extraction = extractTravelInfo("I have 5 days");
  const reply = generateAssistantReply(
    extraction,
    { ...baseContext, durationDays: 5 },
    { suggestionCount: 4 },
  );
  assert.match(reply, /4 places fit so far/);
  assert.match(reply, /Where will you be traveling from\?/);
});

test("reply with refreshed suggestions and complete context nudges toward approving", () => {
  const extraction = extractTravelInfo("I love surfing");
  const fullContext: TravelerContext = {
    ...baseContext,
    startingLocation: "Miami",
    durationDays: 5,
    interests: ["surfing"],
    budget: { amount: 800, currency: "USD" },
    travelDates: { startDate: "March 10", endDate: "March 15" },
  };
  const reply = generateAssistantReply(extraction, fullContext, { suggestionCount: 1 });
  assert.match(reply, /1 place fits so far/);
  assert.match(reply, /Approve the ones you like/);
  assert.doesNotMatch(reply, /Want me to suggest/);
});
