// Run with: node --test lib/*.test.ts (or `npm test`)

import assert from "node:assert/strict";
import test from "node:test";
import type { Destination, TravelerContext } from "@/types/travel";
import { getPlanningState, type PlanningInput } from "./planning-state.ts";

const emptyContext: TravelerContext = {
  startingLocation: "",
  durationDays: 0,
  travelersCount: 1,
  interests: [],
  constraints: [],
  preferredLanguage: "en",
};

function destination(id: string): Destination {
  return {
    id,
    name: id,
    location: "Somewhere",
    description: "",
    categories: [],
    tags: [],
    estimatedVisitDuration: "Half-day",
    estimatedVisitDays: 0.5,
  };
}

function input(overrides: Partial<PlanningInput> = {}): PlanningInput {
  return {
    travelerContext: emptyContext,
    suggestedDestinations: [],
    approvedDestinations: [],
    rejectedDestinationIds: [],
    itineraryStops: [],
    ...overrides,
  };
}

test("a fresh session points the traveler to the chat", () => {
  const state = getPlanningState(input());
  assert.equal(state.hasContext, false);
  assert.equal(state.nextAction.kind, "tell-kai");
  assert.equal(state.nextAction.module, "chat");
});

test("once Kai knows something, the next step is discovering destinations", () => {
  const state = getPlanningState(
    input({ travelerContext: { ...emptyContext, durationDays: 3 } }),
  );
  assert.equal(state.hasContext, true);
  assert.equal(state.nextAction.kind, "discover");
});

test("pending suggestions exclude approved and passed destinations", () => {
  const a = destination("a");
  const b = destination("b");
  const c = destination("c");
  const state = getPlanningState(
    input({
      suggestedDestinations: [a, b, c],
      approvedDestinations: [a],
      rejectedDestinationIds: ["b"],
    }),
  );
  assert.deepEqual(
    state.pendingSuggestions.map((d) => d.id),
    ["c"],
  );
  assert.equal(state.nextAction.kind, "build");
});

test("approved places that aren't on a day are ready to schedule", () => {
  const a = destination("a");
  const b = destination("b");
  const state = getPlanningState(
    input({
      approvedDestinations: [a, b],
      itineraryStops: [{ id: "stop-a", destinationId: "a", day: 1, order: 0, status: "planned" }],
    }),
  );
  assert.deepEqual(
    state.readyToSchedule.map((d) => d.id),
    ["b"],
  );
  assert.equal(state.nextAction.kind, "add-unplanned");
  assert.equal(state.nextAction.module, "itinerary");
});

test("a fully scheduled plan points to the map for review", () => {
  const a = destination("a");
  const state = getPlanningState(
    input({
      approvedDestinations: [a],
      itineraryStops: [{ id: "stop-a", destinationId: "a", day: 1, order: 0, status: "planned" }],
    }),
  );
  assert.equal(state.nextAction.kind, "review");
  assert.equal(state.nextAction.module, "map");
});

test("passing on every suggestion asks for fresh ones", () => {
  const a = destination("a");
  const state = getPlanningState(
    input({ suggestedDestinations: [a], rejectedDestinationIds: ["a"] }),
  );
  assert.equal(state.counts.pending, 0);
  assert.equal(state.nextAction.kind, "discover");
  assert.equal(state.nextAction.cta, "Refresh suggestions");
});
