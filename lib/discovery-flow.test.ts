// Message-to-recommendation tests: each scenario sends real chat messages
// through runConversationTurn (the same function the chat panel uses), so
// extraction, context merging, ranking and the reply are tested together.
// Run with `npm test`.

import assert from "node:assert/strict";
import test from "node:test";
import type { Destination, TravelerContext } from "@/types/travel";
import { runConversationTurn, type ConversationTurnResult } from "./conversation-turn.ts";
import { discoverDestinations, getInterestMatches } from "./discover-destinations.ts";
import { extractTravelInfo } from "./extract-travel-info.ts";

const emptyContext: TravelerContext = {
  startingLocation: "",
  durationDays: 0,
  travelersCount: 1,
  interests: [],
  constraints: [],
  preferredLanguage: "en",
};

/** Sends messages in order, carrying the context forward like the chat does. */
function converse(...messages: string[]): ConversationTurnResult {
  let context = emptyContext;
  let last: ConversationTurnResult | undefined;
  for (const message of messages) {
    last = runConversationTurn({ message, travelerContext: context, excludeIds: [] });
    context = last.travelerContext;
  }
  return last!;
}

const ids = (destinations: Destination[] | null) => (destinations ?? []).map((d) => d.id);
const matches = (d: Destination, context: TravelerContext) => getInterestMatches(d, context.interests);
const hasCategory = (d: Destination, ...categories: string[]) =>
  d.categories.some((c) => categories.includes(c));

// ── Nightlife ──────────────────────────────────────────────────────────────

test("nightlife: the original Android message is understood as a nightlife request", () => {
  const turn = converse(
    "I'm arriving next week at Comalapa airport. I'll be there for 5 days. Which are the best party places I could go?",
  );
  assert.equal(turn.travelerContext.durationDays, 5);
  assert.deepEqual(turn.travelerContext.interests, ["nightlife"]);
  assert.ok(turn.suggestions && turn.suggestions.length >= 3);
});

test("nightlife: every suggestion is relevant to nightlife; strongest matches come first", () => {
  const turn = converse("I'll arrive at Comalapa next week. I'll stay for 5 days and want party places.");
  const suggestions = turn.suggestions!;
  for (const d of suggestions) {
    assert.ok(
      matches(d, turn.travelerContext).some((m) => m.interest === "nightlife"),
      `${d.name} should relate to nightlife`,
    );
  }
  // The top three are places whose primary character is nightlife.
  for (const d of suggestions.slice(0, 3)) {
    assert.ok(hasCategory(d, "nightlife"), `${d.name} should be a primary nightlife area`);
  }
  assert.match(turn.reply, /match your interest in nightlife/);
});

test("nightlife: unrelated attractions from the original bug report are not suggested", () => {
  const turn = converse("I'll arrive at Comalapa next week. I'll stay for 5 days and want party places.");
  for (const unrelated of ["santa-ana-volcano", "joya-de-ceren", "lake-coatepeque", "tazumal"]) {
    assert.ok(!ids(turn.suggestions).includes(unrelated), `${unrelated} should not be suggested`);
  }
});

// ── Beaches ────────────────────────────────────────────────────────────────

test("beaches: surf and beach destinations dominate", () => {
  const turn = converse("I have 4 days and want surfing and beaches.");
  assert.deepEqual(turn.travelerContext.interests.sort(), ["beaches", "surfing"]);
  const suggestions = turn.suggestions!;
  assert.ok(suggestions.length >= 3);
  for (const d of suggestions) {
    assert.ok(hasCategory(d, "beach", "surf"), `${d.name} should be a beach/surf destination`);
  }
});

// ── Nature ─────────────────────────────────────────────────────────────────

test("nature: volcano, hiking and nature destinations dominate", () => {
  const turn = converse("I want volcanoes, hiking and nature.");
  const suggestions = turn.suggestions!;
  assert.equal(suggestions.length, 6);
  for (const d of suggestions) {
    assert.ok(hasCategory(d, "volcano", "nature"), `${d.name} should be a nature/volcano destination`);
  }
  // Places matching all three interests (the volcanoes) rank first.
  assert.ok(hasCategory(suggestions[0], "volcano"));
});

// ── Mixed interests ────────────────────────────────────────────────────────

test("mixed: beaches, food and nightlife are all represented", () => {
  const turn = converse("I want beaches, good food and nightlife.");
  const context = turn.travelerContext;
  assert.deepEqual([...context.interests].sort(), ["beaches", "food", "nightlife"]);
  const suggestions = turn.suggestions!;
  for (const interest of ["beaches", "food", "nightlife"]) {
    assert.ok(
      suggestions.some((d) => matches(d, context).some((m) => m.interest === interest)),
      `some suggestion should cover ${interest}`,
    );
  }
  for (const d of suggestions) {
    assert.ok(matches(d, context).length > 0, `${d.name} should match at least one interest`);
  }
  // A place matching two interests (beach + nightlife: El Tunco) ranks first.
  assert.ok(matches(suggestions[0], context).length >= 2);
});

// ── Context preservation ───────────────────────────────────────────────────

test("context: interests survive later messages about length, budget, origin and dates", () => {
  let context = emptyContext;
  const send = (message: string) => {
    const turn = runConversationTurn({ message, travelerContext: context, excludeIds: [] });
    context = turn.travelerContext;
    return turn;
  };

  send("Which are the best party places?");
  assert.deepEqual(context.interests, ["nightlife"]);

  send("I'll be there for 5 days.");
  send("My budget is around $500.");
  send("I'm flying from Toronto.");
  const last = send("From March 10 to March 15.");

  assert.deepEqual(context.interests, ["nightlife"], "nightlife must not be lost");
  assert.equal(context.durationDays, 5);
  assert.deepEqual(context.budget, { amount: 500, currency: "USD" });
  assert.equal(context.startingLocation, "Toronto");
  assert.deepEqual(context.travelDates, { startDate: "March 10", endDate: "March 15" });

  // The latest re-ranking (triggered by the dates) still leads with nightlife.
  for (const d of last.suggestions!.slice(0, 3)) {
    assert.ok(hasCategory(d, "nightlife"), `${d.name} should still be a nightlife pick`);
  }
});

test("context: new interests add to earlier ones instead of replacing them", () => {
  const turn = converse("I love surfing.", "I'd also like some nightlife.", "And good food, 6 days.");
  assert.deepEqual(turn.travelerContext.interests, ["surfing", "nightlife", "food"]);
  assert.equal(turn.travelerContext.durationDays, 6);
});

test("context: a message with nothing new keeps the current suggestions", () => {
  let context = emptyContext;
  const first = runConversationTurn({ message: "party places please", travelerContext: context, excludeIds: [] });
  context = first.travelerContext;
  const second = runConversationTurn({ message: "Thanks!", travelerContext: context, excludeIds: [] });
  assert.equal(second.suggestions, null);
  assert.deepEqual(second.travelerContext.interests, ["nightlife"]);
});

// ── Unrelated destinations ─────────────────────────────────────────────────

test("unrelated: budget and trip length never push a non-matching place above matches", () => {
  const turn = converse("2 days, budget $40, I want nightlife.");
  // Cheap, short attractions fit budget and length perfectly but don't match nightlife.
  for (const d of turn.suggestions!) {
    assert.ok(matches(d, turn.travelerContext).length > 0, `${d.name} should match nightlife`);
  }
});

test("unrelated: with few matches, general ideas are added last and labelled honestly", () => {
  const turn = converse("I'd like hot springs and a spa day.");
  const context = turn.travelerContext;
  assert.deepEqual(context.interests, ["wellness"]);
  const suggestions = turn.suggestions!;
  assert.equal(suggestions.length, 3);
  assert.equal(suggestions[0].id, "termales-de-santa-teresa");
  const general = suggestions.filter((d) => matches(d, context).length === 0);
  assert.equal(general.length, 2);
  // General ideas come after every real match.
  assert.ok(suggestions.slice(-general.length).every((d) => general.includes(d)));
  assert.match(turn.reply, /1 place matches your interest in wellness/);
  assert.match(turn.reply, /2 general ideas, marked as not a direct match/);
});

test("unrelated: already approved or passed places are not suggested again", () => {
  const turn = runConversationTurn({
    message: "party places",
    travelerContext: emptyContext,
    excludeIds: ["zona-rosa", "el-tunco"],
  });
  assert.ok(!ids(turn.suggestions).includes("zona-rosa"));
  assert.ok(!ids(turn.suggestions).includes("el-tunco"));
  // Only two nightlife places remain, so they lead and one labelled general idea fills the list.
  const [first, second, third] = turn.suggestions!;
  assert.ok(getInterestMatches(first, ["nightlife"]).length > 0);
  assert.ok(getInterestMatches(second, ["nightlife"]).length > 0);
  assert.equal(getInterestMatches(third, ["nightlife"]).length, 0);
  assert.match(turn.reply, /2 places match your interest in nightlife/);
});

// ── No interests yet ───────────────────────────────────────────────────────

test("no interests: a varied starter set rather than one kind of place", () => {
  const starter = discoverDestinations(emptyContext);
  assert.equal(starter.length, 6);
  const primaryCategories = new Set(starter.map((d) => d.categories[0]));
  assert.equal(primaryCategories.size, 6, `expected variety, got ${[...primaryCategories].join(", ")}`);
});

// ── Phrasing ───────────────────────────────────────────────────────────────

test("phrasing: natural wording maps to the right interests", () => {
  const cases: [string, string[]][] = [
    ["Where can we go clubbing or to some bars?", ["nightlife"]],
    ["A night out with live music", ["nightlife"]],
    ["We want to hit the waves and chill on the coast", ["surfing", "beaches", "relaxation"]],
    ["Trekking on a volcano crater trail", ["volcanoes", "hiking"]],
    ["Mayan ruins and museums", ["culture", "history"]],
    ["Best pupusas and street food", ["food"]],
    ["Coffee farms tour", ["coffee"]],
    ["Zip-lining and kayaking", ["adventure"]],
    ["Souvenirs and handicrafts markets", ["shopping"]],
    ["Something for the kids and the whole family", ["family"]],
    ["A boat ride on a crater lake", ["volcanoes", "lakes"]],
  ];
  for (const [message, expected] of cases) {
    assert.deepEqual(
      [...extractTravelInfo(message).newInterests].sort(),
      [...expected].sort(),
      `"${message}"`,
    );
  }
});

test("phrasing: everyday words don't create false interests", () => {
  for (const message of [
    "I'm arriving next week at Comalapa airport.",
    "Let's meet at a coffee shop", // coffee only, not shopping
    "We want to go out to the coast", // beaches only, not nightlife
    "I'll start in the capital", // "start" is not "art"
  ]) {
    const interests = extractTravelInfo(message).newInterests;
    assert.ok(!interests.includes("nightlife"), `"${message}" → ${interests}`);
    assert.ok(!interests.includes("shopping"), `"${message}" → ${interests}`);
    assert.ok(!interests.includes("culture"), `"${message}" → ${interests}`);
  }
});
