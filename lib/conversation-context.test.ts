// Contextual conversation tests: short answers to Kai's follow-up questions,
// and waterfall interest discovery. Every test goes through runConversationTurn
// (what the chat panel calls), carrying the context and the "Kai has already
// replied" flag forward exactly like the chat does. Run with `npm test`.

import assert from "node:assert/strict";
import test from "node:test";
import type { TravelerContext } from "@/types/travel";
import { runConversationTurn, type ConversationTurnResult } from "./conversation-turn.ts";
import { getInterestMatches } from "./discover-destinations.ts";
import { extractTravelInfo } from "./extract-travel-info.ts";

const emptyContext: TravelerContext = {
  startingLocation: "",
  durationDays: 0,
  travelersCount: 1,
  interests: [],
  constraints: [],
  preferredLanguage: "en",
};

/** A chat session: each send() is one message → reply, like the chat panel. */
function chat(start: TravelerContext = emptyContext) {
  let context = start;
  let kaiHasReplied = false;
  const turns: ConversationTurnResult[] = [];
  return {
    send(message: string): ConversationTurnResult {
      const turn = runConversationTurn({ message, travelerContext: context, excludeIds: [], isFollowUp: kaiHasReplied });
      context = turn.travelerContext;
      kaiHasReplied = true;
      turns.push(turn);
      return turn;
    },
    get context() {
      return context;
    },
    turns,
  };
}

const ORIGIN_QUESTION = "Where will you be traveling from?";

// ── The exact reported conversation ────────────────────────────────────────

test("regression: the reported cascades → usa → united states conversation", () => {
  const session = chat();

  const first = session.send("show me all the cascades in el salvador");
  assert.deepEqual(session.context.interests, ["waterfalls"]);
  assert.equal(session.context.startingLocation, "", "El Salvador is the destination, not the origin");
  assert.ok(first.suggestions && first.suggestions.length > 0, "waterfall suggestions are produced");
  assert.match(first.reply, /your interest in waterfalls/);
  assert.match(first.reply, /Where will you be traveling from\?$/);

  const second = session.send("usa");
  assert.equal(second.pendingField, "startingLocation");
  assert.equal(session.context.startingLocation, "United States");
  assert.match(second.reply, /traveling from the United States/);
  assert.ok(!second.reply.includes(ORIGIN_QUESTION), "origin is not asked again");
  assert.match(second.reply, /How many days do you have for this trip\?/);
  assert.deepEqual(session.context.interests, ["waterfalls"], "the waterfall interest is kept");

  const third = session.send("united states");
  assert.equal(session.context.startingLocation, "United States");
  assert.ok(!third.reply.includes(ORIGIN_QUESTION), "origin is still not asked again");
  assert.deepEqual(session.context.interests, ["waterfalls"]);

  // Kai never repeats the identical reply.
  const replies = session.turns.map((t) => t.reply);
  assert.equal(new Set(replies).size, replies.length);
});

// ── Origin answers ─────────────────────────────────────────────────────────

test("origin: short answers to 'Where will you be traveling from?'", () => {
  const cases: [string, string][] = [
    ["USA", "United States"],
    ["usa", "United States"],
    ["United States", "United States"],
    ["the US", "United States"],
    ["Miami", "Miami"],
    ["miami", "Miami"],
    ["Toronto", "Toronto"],
    ["Canada", "Canada"],
    ["London", "London"],
    ["new york", "New York"],
    ["I'm from london, uk", "London, United Kingdom"],
    ["from madrid", "Madrid"],
    ["we live in mexico city", "Mexico City"],
  ];
  for (const [answer, expected] of cases) {
    const session = chat();
    session.send("I love beaches"); // Kai replies and asks for the origin
    session.send(answer);
    assert.equal(session.context.startingLocation, expected, `"${answer}"`);
  }
});

test("origin: destinations, interests, dates and chit-chat are not taken as the origin", () => {
  for (const answer of [
    "El Tunco",
    "el salvador",
    "Santa Ana",
    "Juayua",
    "beaches", // an interest
    "March 10 to March 15", // dates
    "5 days", // a duration
    "thanks",
    "ok",
    "what do you recommend?",
  ]) {
    const session = chat();
    session.send("I love surfing");
    session.send(answer);
    assert.equal(session.context.startingLocation, "", `"${answer}" must not become the origin`);
  }
});

test("origin: an unreadable answer gets a hint instead of the identical question", () => {
  const session = chat();
  session.send("I love surfing");
  const turn = session.send("what do you recommend?");
  assert.match(turn.reply, /^Sorry, I didn't catch that\. Where will you be traveling from\? A city or country is enough/);
});

// ── Duration, budget and dates answers ─────────────────────────────────────

test("duration: short answers to 'How many days do you have?'", () => {
  const cases: [string, number][] = [
    ["5 days", 5],
    ["5", 5],
    ["about 7", 7],
    ["five", 5],
    ["10 nights", 10],
    ["two weeks", 14],
    ["a week", 7],
  ];
  for (const [answer, expected] of cases) {
    const session = chat();
    session.send("I love surfing");
    session.send("usa");
    const turn = session.send(answer);
    assert.equal(turn.pendingField, "durationDays", `"${answer}" answers the duration question`);
    assert.equal(session.context.durationDays, expected, `"${answer}"`);
    assert.equal(session.context.startingLocation, "United States", "origin kept");
  }
});

test("budget: short answers to 'Do you have a rough budget in mind?'", () => {
  const cases: [string, number][] = [
    ["800", 800],
    ["$800", 800],
    ["around 1,200", 1200],
    ["1.5k total", 1500],
  ];
  for (const [answer, expected] of cases) {
    const session = chat();
    session.send("I love surfing, 5 days, flying from Miami");
    const turn = session.send(answer);
    assert.equal(turn.pendingField, "budget", `"${answer}" answers the budget question`);
    assert.deepEqual(session.context.budget, { amount: expected, currency: "USD" }, `"${answer}"`);
    assert.equal(session.context.durationDays, 5, "duration kept, not overwritten by the budget number");
  }
});

test("dates: a same-month range answers 'Do you know your travel dates yet?'", () => {
  const session = chat();
  session.send("I love surfing, 5 days, flying from Miami, budget $800");
  const turn = session.send("march 10 to 15");
  assert.equal(turn.pendingField, "travelDates");
  assert.deepEqual(session.context.travelDates, { startDate: "March 10", endDate: "March 15" });
});

test("a bare number only counts for the question that was asked", () => {
  // Kai is asking for the origin, so "5" is neither an origin nor a duration.
  const session = chat();
  session.send("I love surfing");
  session.send("5");
  assert.equal(session.context.startingLocation, "");
  assert.equal(session.context.durationDays, 0);
  // Without any pending question (first message), short answers aren't guessed at.
  const fresh = chat();
  fresh.send("usa");
  assert.equal(fresh.context.startingLocation, "");
});

// ── Skipping and not repeating ─────────────────────────────────────────────

test("'not sure' skips a question so Kai moves on instead of asking again", () => {
  const session = chat();
  session.send("I love surfing");
  const turn = session.send("not sure yet");
  assert.match(turn.reply, /^No problem — we can leave that for later\. How many days/);
  assert.deepEqual(session.context.skippedQuestions, ["startingLocation"]);
  // A later explicit answer is still accepted.
  session.send("I'm flying from Toronto");
  assert.equal(session.context.startingLocation, "Toronto");
});

test("each follow-up question is asked once it's actually missing, in order, and never after it's answered", () => {
  const session = chat();
  const asked = [
    session.send("I love volcanoes").reply,
    session.send("canada").reply,
    session.send("6").reply,
    session.send("1000").reply,
  ];
  assert.match(asked[0], /Where will you be traveling from\?/);
  assert.match(asked[1], /How many days/);
  assert.match(asked[2], /rough budget/);
  assert.match(asked[3], /travel dates/);
  assert.deepEqual(
    { from: session.context.startingLocation, days: session.context.durationDays, budget: session.context.budget?.amount, interests: session.context.interests },
    { from: "Canada", days: 6, budget: 1000, interests: ["volcanoes"] },
  );
});

test("explicit sentences keep working without a pending question", () => {
  const extraction = extractTravelInfo("I'm flying from Toronto for 2 weeks with $1500, March 3 to March 17");
  assert.equal(extraction.contextUpdate.startingLocation, "Toronto");
  assert.equal(extraction.contextUpdate.durationDays, 14);
  assert.deepEqual(extraction.contextUpdate.budget, { amount: 1500, currency: "USD" });
  assert.deepEqual(extraction.contextUpdate.travelDates, { startDate: "March 3", endDate: "March 17" });
});

// ── Waterfalls ─────────────────────────────────────────────────────────────

test("waterfalls: natural phrasings map to the waterfalls interest (not generic nature)", () => {
  for (const message of [
    "show me all the cascades in el salvador",
    "Are there waterfalls?",
    "I want to see some water falls",
    "cascadas cerca de la costa",
    "Los chorros",
  ]) {
    assert.deepEqual(extractTravelInfo(message).newInterests, ["waterfalls"], `"${message}"`);
  }
});

test("waterfalls: suggestions are waterfall places, the dedicated one first", () => {
  const session = chat();
  const turn = session.send("show me all the cascades in el salvador");
  const suggestions = turn.suggestions!;
  assert.equal(suggestions[0].id, "cascadas-de-tamanique");
  for (const d of suggestions) {
    assert.ok(
      getInterestMatches(d, ["waterfalls"]).length > 0,
      `${d.name} should be a waterfall destination`,
    );
  }
  assert.deepEqual(
    suggestions.map((d) => d.id).sort(),
    ["cascadas-de-tamanique", "el-imposible", "juayua-coffee-route"].sort(),
  );
});
