// End-to-end planner pipeline with a mocked model:
// store → buildPlannerRequest → POST /api/planner (real route) → NVIDIA client
// (mocked HTTP) → validation → applyPlannerResponse → commit to the real,
// persisted Zustand store. Conversations run over several turns.
import "./testing.ts"; // installs localStorage before the store loads

import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { POST } from "../../app/api/planner/route.ts";
import {
  buildPlannerRequest,
  commitPlannerOutcome,
  getPlannerSnapshot,
  refreshSuggestions,
} from "../../stores/planning-actions.ts";
import { useTravelStore } from "../../stores/travel-store.ts";
import { getInterestMatches } from "../discover-destinations.ts";
import { applyPlannerResponse } from "./apply.ts";
import { callPlanner } from "./client.ts";
import { distanceKm, findDestination } from "./search.ts";
import { mockNvidiaApi, modelOutput, type RecordedCall } from "./testing.ts";
import type { PlannerResponse } from "./types.ts";

const realFetch = globalThis.fetch;
let modelCalls: RecordedCall[] = [];

/** Scripts what the "model" answers for the next planner call(s). */
function modelWillAnswer(...outputs: (string | number | Error)[]) {
  const api = mockNvidiaApi(outputs);
  modelCalls = api.calls;
  globalThis.fetch = api.fetchImpl as typeof fetch;
}

beforeEach(() => {
  process.env.NVIDIA_API_KEY = "test-key";
  useTravelStore.getState().clearSession();
  console.warn = () => {};
  console.error = () => {};
});
afterEach(() => {
  globalThis.fetch = realFetch;
  delete process.env.NVIDIA_API_KEY;
});

/** One chat message through the real route and pipeline; returns the reply. */
async function send(message: string): Promise<{ status: number; reply?: string; response?: PlannerResponse }> {
  const state = useTravelStore.getState();
  state.addConversationMessage({ id: crypto.randomUUID(), role: "user", content: message, timestamp: Date.now() });
  const res = await POST(
    new Request("http://kai.test/api/planner", {
      method: "POST",
      body: JSON.stringify(buildPlannerRequest(message)),
    }),
  );
  const body = await res.json();
  if (res.status !== 200) return { status: res.status };
  const outcome = applyPlannerResponse(getPlannerSnapshot(), body.response, { droppedIds: body.droppedIds });
  commitPlannerOutcome(outcome);
  state.addConversationMessage({ id: crypto.randomUUID(), role: "assistant", content: outcome.reply, timestamp: Date.now() });
  return { status: 200, reply: outcome.reply, response: body.response };
}

const shownIds = () => useTravelStore.getState().suggestedDestinations.map((d) => d.id);
const search = (partial: Record<string, unknown>) => ({
  interests: [],
  excludeInterests: [],
  excludeDestinationIds: [],
  areas: [],
  ...partial,
});

test("changing the requested category changes the results", async () => {
  modelWillAnswer(
    modelOutput({
      search: search({ mode: "new", interests: ["lakes"], summary: "Lakes" }),
      picks: [
        { id: "lake-coatepeque", reason: "Crater lake with calm water" },
        { id: "lake-ilopango", reason: "Largest lake, close to the capital" },
      ],
      reply: "Here are El Salvador's lakes.",
    }),
  );
  await send("Show me lakes");
  assert.deepEqual(shownIds().slice(0, 2), ["lake-coatepeque", "lake-ilopango"], "the model's picks lead");
  assert.ok(useTravelStore.getState().suggestedDestinations.every((d) => d.tags.includes("lakes")));
  assert.equal(useTravelStore.getState().suggestionSource, "ai");
  assert.equal(useTravelStore.getState().suggestionReasons["lake-coatepeque"], "Crater lake with calm water");
  const lakesShown = shownIds();

  // No picks this time: the app searches the catalog with the interpreted intent.
  modelWillAnswer(
    modelOutput({
      search: search({ mode: "new", interests: ["waterfalls"], areas: ["coast"], summary: "Waterfalls near the coast" }),
      reply: "Switching to waterfalls by the coast.",
    }),
  );
  const { reply } = await send("Actually, show me waterfalls near the coast");
  const waterfalls = useTravelStore.getState().suggestedDestinations;
  assert.equal(waterfalls[0].id, "cascadas-de-tamanique");
  assert.ok(waterfalls.every((d) => d.tags.includes("waterfalls") && d.area === "coast"));
  assert.equal(shownIds().filter((id) => lakesShown.includes(id)).length, 0, "nothing from the lakes search remains");
  assert.match(reply!, /Showing \d+ places? for “Waterfalls near the coast”/);
});

test("multiple interests are respected", async () => {
  modelWillAnswer(
    modelOutput({
      preferences: { addInterests: ["beaches", "nightlife"], removeInterests: [], avoid: [], unavoid: [] },
      search: search({ mode: "new", interests: ["beaches", "nightlife"], summary: "Beaches & nightlife" }),
      reply: "A mix of beaches and nightlife coming up.",
    }),
  );
  await send("I want a mix of beaches and nightlife");
  const shown = useTravelStore.getState().suggestedDestinations;
  assert.equal(shown[0].id, "el-tunco");
  for (const interest of ["beaches", "nightlife"]) {
    assert.ok(shown.some((d) => getInterestMatches(d, [interest]).length > 0), `covers ${interest}`);
  }
  assert.deepEqual(useTravelStore.getState().travelerContext.interests, ["beaches", "nightlife"]);
});

test("exclusions apply to what's on screen now and to later searches", async () => {
  modelWillAnswer(
    modelOutput({
      search: search({ mode: "new", interests: ["history", "culture"], summary: "History & culture" }),
      reply: "Here's some history and culture.",
    }),
  );
  await send("Show me history and culture");
  assert.ok(shownIds().includes("joya-de-ceren"));

  modelWillAnswer(
    modelOutput({
      preferences: { addInterests: [], removeInterests: [], avoid: ["museums"], unavoid: [] },
      search: search({ mode: "keep" }),
      reply: "Got it — no museums.",
    }),
  );
  await send("I don't want museums");
  for (const id of ["joya-de-ceren", "tazumal", "centro-historico-san-salvador"]) {
    assert.ok(!shownIds().includes(id), `${id} has a museum and must disappear`);
  }
  assert.deepEqual(useTravelStore.getState().travelerContext.avoidInterests, ["museums"]);

  // A later search keeps honoring the standing exclusion, even if the model picks a museum.
  modelWillAnswer(
    modelOutput({
      search: search({ mode: "new", interests: ["history"], summary: "History" }),
      picks: [{ id: "tazumal", reason: "Mayan ruins" }],
      reply: "Here's history.",
    }),
  );
  const { reply } = await send("What about history?");
  assert.ok(!shownIds().includes("tazumal"), "the model's museum pick is rejected");
  assert.ok(shownIds().includes("suchitoto"), "the curated history place without a museum remains");
  for (const d of useTravelStore.getState().suggestedDestinations) {
    assert.ok(d.tags.includes("history"), `${d.name} is a history place`);
    assert.ok(!d.tags.includes("museums"), `${d.name} must not be a museum`);
  }
  assert.match(reply!, /Showing \d+ places? for “History”/);

  // And a request nothing can satisfy says so instead of showing unrelated places.
  modelWillAnswer(
    modelOutput({
      search: search({ mode: "new", interests: ["surfing"], areas: ["north"], summary: "Surfing in the north" }),
      reply: "Let me check the north.",
    }),
  );
  const empty = await send("Any surf spots up north?");
  assert.deepEqual(shownIds(), []);
  assert.match(empty.reply!, /Nothing in Kai's catalog matches “Surfing in the north” yet/);
});

test("the model can't invent places or pad results with unrelated ones", async () => {
  modelWillAnswer(
    modelOutput({
      search: search({ mode: "new", interests: ["nightlife"], summary: "Nightlife" }),
      picks: [
        { id: "coco-bongo-san-salvador", reason: "Invented club" },
        { id: "zona-rosa", reason: "The capital's best-known nightlife district" },
        { id: "santa-ana-volcano", reason: "Great views" },
      ],
      reply: "Let's go out!",
    }),
  );
  const { reply } = await send("Find places where I can party");
  assert.equal(shownIds()[0], "zona-rosa", "the valid pick leads");
  assert.ok(!shownIds().includes("santa-ana-volcano") && !shownIds().includes("coco-bongo-san-salvador"));
  for (const d of useTravelStore.getState().suggestedDestinations) {
    assert.ok(getInterestMatches(d, ["nightlife"]).length > 0, `${d.name} is a nightlife place`);
  }
  // The reply says what was left out, so it can't contradict the results.
  assert.ok(
    reply!.includes(
      "Left out: Santa Ana Volcano (Ilamatepec) (not one of the kinds of places you asked for); 1 suggestion that isn't in Kai's catalog.",
    ),
    reply,
  );
  for (const d of useTravelStore.getState().suggestedDestinations) {
    assert.ok(getInterestMatches(d, ["nightlife"]).length > 0);
  }
});

test("refine vs new: 'somewhere quieter' adjusts the current search", async () => {
  modelWillAnswer(modelOutput({ search: search({ mode: "new", interests: ["beaches"], summary: "Beaches" }), reply: "Beaches!" }));
  await send("Show me beaches");
  assert.ok(shownIds().includes("el-tunco"));

  modelWillAnswer(modelOutput({ search: search({ mode: "refine", vibe: "quiet", summary: "Quiet beaches" }), reply: "Quieter ones." }));
  await send("I want somewhere quieter");
  assert.ok(!shownIds().includes("el-tunco"), "lively El Tunco is gone");
  assert.equal(shownIds()[0], "el-zonte");
  const active = useTravelStore.getState().activeSearch!;
  assert.deepEqual(active.interests, ["beaches"], "refine keeps the earlier criteria");
  assert.equal(active.vibe, "quiet");
});

test("'replace these with more adventurous options' excludes the current ones", async () => {
  modelWillAnswer(modelOutput({ search: search({ mode: "new", interests: ["nature"], summary: "Nature" }), reply: "Nature." }));
  await send("Show me nature");
  const before = shownIds();

  modelWillAnswer(
    modelOutput({
      search: search({ mode: "new", interests: ["adventure"], excludeDestinationIds: before, summary: "More adventurous" }),
      reply: "Swapping in more adventurous options.",
    }),
  );
  await send("Replace these destinations with more adventurous options");
  assert.ok(shownIds().length > 0);
  assert.equal(shownIds().filter((id) => before.includes(id)).length, 0);
  for (const d of useTravelStore.getState().suggestedDestinations) {
    assert.ok(getInterestMatches(d, ["adventure"]).length > 0);
  }
});

test("'what else is nearby' and 'cheaper' use catalog geography and cost estimates", async () => {
  useTravelStore.getState().approveDestination(findDestination("el-tunco")!);
  modelWillAnswer(
    modelOutput({ search: search({ mode: "new", nearDestinationId: "el-tunco", summary: "Near El Tunco" }), reply: "Nearby:" }),
  );
  await send("What else can I visit nearby?");
  const tunco = findDestination("el-tunco")!;
  assert.ok(shownIds().length > 0);
  for (const d of useTravelStore.getState().suggestedDestinations) {
    assert.ok(distanceKm(tunco, d)! <= 40, `${d.name} is nearby`);
  }

  modelWillAnswer(modelOutput({ search: search({ mode: "new", maxPriceLevel: "low", summary: "Low-cost places" }), reply: "Cheaper:" }));
  await send("Show me places that are cheaper");
  assert.ok(shownIds().length > 0);
  for (const d of useTravelStore.getState().suggestedDestinations) {
    const avg = (d.estimatedCost!.minAmount + d.estimatedCost!.maxAmount) / 2;
    assert.ok(avg <= 25, `${d.name} has a low estimate`);
  }
});

test("conversation context is preserved and sent to the model on every turn", async () => {
  modelWillAnswer(modelOutput({ context: { startingLocation: "Toronto", durationDays: 5 }, reply: "Noted." }));
  await send("I'm coming from Toronto for 5 days");

  modelWillAnswer(modelOutput({ search: search({ mode: "new", interests: ["beaches"], summary: "Beaches" }), reply: "Beaches." }));
  await send("show me beaches");
  const beaches = shownIds();

  modelWillAnswer(modelOutput({ context: { budgetUsd: 800 }, reply: "Budget noted." }));
  await send("my budget is 800");

  const { travelerContext } = useTravelStore.getState();
  assert.equal(travelerContext.startingLocation, "Toronto");
  assert.equal(travelerContext.durationDays, 5);
  assert.deepEqual(travelerContext.budget, { amount: 800, currency: "USD" });
  assert.deepEqual(shownIds(), beaches, "a trip-details-only message keeps the suggestions");

  const lastPrompt = modelCalls[0].body.messages as { role: string; content: string }[];
  const finalUser = lastPrompt[lastPrompt.length - 1].content;
  assert.match(finalUser, /"startingLocation":"Toronto"/);
  assert.match(finalUser, /"durationDays":5/);
  assert.match(finalUser, /"summary":"Beaches"/);
  assert.ok(lastPrompt.some((m) => m.role === "user" && m.content === "show me beaches"), "history includes earlier turns");

  // Regression from the live model: nulls for unmentioned fields must not erase anything.
  modelWillAnswer(
    modelOutput({
      context: { startingLocation: null, durationDays: null, budgetUsd: null, travelDates: null },
      search: search({ mode: "new", interests: ["lakes"], summary: "Lakes" }),
      reply: "Lakes.",
    }),
  );
  await send("now show me lakes");
  assert.equal(useTravelStore.getState().travelerContext.startingLocation, "Toronto");
  assert.equal(useTravelStore.getState().travelerContext.durationDays, 5);
  assert.deepEqual(useTravelStore.getState().travelerContext.budget, { amount: 800, currency: "USD" });

  modelWillAnswer(modelOutput({ context: { clear: ["budgetUsd"] }, reply: "Budget removed." }));
  await send("forget the budget");
  assert.equal(useTravelStore.getState().travelerContext.budget, undefined);
  assert.equal(useTravelStore.getState().travelerContext.startingLocation, "Toronto");
});

test("a pick's reason can't claim a price the catalog doesn't have", async () => {
  modelWillAnswer(
    modelOutput({
      search: search({ mode: "new", interests: ["waterfalls"], summary: "Waterfalls" }),
      picks: [
        { id: "cascadas-de-tamanique", reason: "Guided waterfall hike, moderate price." }, // no price in catalog
        { id: "el-imposible", reason: "Forest waterfalls at a moderate cost." }, // catalog has an estimate
      ],
      reply: "Waterfalls.",
    }),
  );
  await send("show me waterfalls");
  const reasons = useTravelStore.getState().suggestionReasons;
  assert.doesNotMatch(reasons["cascadas-de-tamanique"], /price|cost/i);
  assert.equal(reasons["cascadas-de-tamanique"], "Matches waterfalls");
  assert.equal(reasons["el-imposible"], "Forest waterfalls at a moderate cost.");
});

test("itinerary instructions use the existing approval and itinerary functions", async () => {
  modelWillAnswer(
    modelOutput({ itinerary: { action: "add", destinationIds: ["el-tunco", "zona-rosa"] }, reply: "Added both." }),
  );
  await send("Add El Tunco and Zona Rosa to my trip");
  const state = useTravelStore.getState();
  assert.deepEqual(state.approvedDestinations.map((d) => d.id).sort(), ["el-tunco", "zona-rosa"]);
  assert.deepEqual(state.itineraryStops.map((s) => s.destinationId).sort(), ["el-tunco", "zona-rosa"]);

  modelWillAnswer(modelOutput({ itinerary: { action: "remove", destinationIds: ["zona-rosa"] }, reply: "Removed." }));
  await send("Remove Zona Rosa");
  assert.deepEqual(useTravelStore.getState().itineraryStops.map((s) => s.destinationId), ["el-tunco"]);
});

test("the plan, AI search and reasons persist to localStorage", async () => {
  modelWillAnswer(
    modelOutput({
      search: search({ mode: "new", interests: ["lakes"], summary: "Lakes" }),
      picks: [{ id: "lake-coatepeque", reason: "Crater lake" }],
      reply: "Lakes.",
    }),
  );
  await send("Show me lakes");
  const saved = JSON.parse(localStorage.getItem("kai-travel-session")!).state;
  assert.equal(saved.activeSearch.summary, "Lakes");
  assert.equal(saved.suggestionSource, "ai");
  assert.equal(saved.suggestionReasons["lake-coatepeque"], "Crater lake");
  assert.equal(saved.suggestedDestinations[0].id, "lake-coatepeque");
  assert.ok(saved.suggestedDestinations.every((d: { tags: string[] }) => d.tags.includes("lakes")));
  assert.ok(saved.conversationMessages.length >= 2);
  assert.equal(saved.isPlanning, undefined, "the transient planning flag is not persisted");

  // "Refresh" re-runs the AI search without calling the model.
  useTravelStore.getState().showSuggestions({ suggestions: [], reasons: {}, source: "ai" });
  refreshSuggestions();
  assert.ok(shownIds().includes("lake-coatepeque") && shownIds().includes("lake-ilopango"));
  assert.ok(useTravelStore.getState().suggestedDestinations.every((d) => d.tags.includes("lakes")));
});

test("failures are reported, never dressed up as AI results", async () => {
  delete process.env.NVIDIA_API_KEY;
  assert.equal((await send("Show me lakes")).status, 503);

  process.env.NVIDIA_API_KEY = "test-key";
  modelWillAnswer(500);
  assert.equal((await send("Show me lakes")).status, 502);
  modelWillAnswer("not json", "still not json");
  assert.equal((await send("Show me lakes")).status, 502);
  modelWillAnswer(new Error("ECONNREFUSED"));
  assert.equal((await send("Show me lakes")).status, 502);

  assert.equal(useTravelStore.getState().suggestionSource, null, "nothing was presented as AI-generated");
  assert.deepEqual(shownIds(), []);

  // The browser client maps these to a reason the chat uses to fall back openly.
  const notConfigured = await callPlanner(buildPlannerRequest("hi"), (async () =>
    Response.json({ error: "not_configured" }, { status: 503 })) as typeof fetch);
  assert.deepEqual(notConfigured, { ok: false, reason: "not_configured" });
  const down = await callPlanner(buildPlannerRequest("hi"), (async () => {
    throw new Error("offline");
  }) as typeof fetch);
  assert.deepEqual(down, { ok: false, reason: "unavailable" });
});
