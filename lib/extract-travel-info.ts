import type { Money, TravelDates, TravelerContext } from "@/types/travel";

export type TravelInfoExtraction = {
  contextUpdate: Partial<TravelerContext>;
  newInterests: string[];
  hasNewInfo: boolean;
};

const WORD_NUMBERS: Record<string, number> = {
  a: 1,
  an: 1,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  twenty: 20,
};

function extractDurationDays(message: string): number | undefined {
  const digitDayMatch = message.match(/\b(\d{1,3})\s*-?\s*days?\b/i);
  if (digitDayMatch) return parseInt(digitDayMatch[1], 10);

  const digitWeekMatch = message.match(/\b(\d{1,2})\s*-?\s*weeks?\b/i);
  if (digitWeekMatch) return parseInt(digitWeekMatch[1], 10) * 7;

  const wordDayMatch = message.match(/\b([a-z]+)\s+days?\b/i);
  if (wordDayMatch) {
    const value = WORD_NUMBERS[wordDayMatch[1].toLowerCase()];
    if (value) return value;
  }

  const wordWeekMatch = message.match(/\b([a-z]+)\s+weeks?\b/i);
  if (wordWeekMatch) {
    const value = WORD_NUMBERS[wordWeekMatch[1].toLowerCase()];
    if (value) return value * 7;
  }

  if (/\ba\s+weekend\b/i.test(message)) return 2;

  return undefined;
}

function parseAmount(raw: string): number {
  return parseFloat(raw.replace(/,/g, ""));
}

function extractBudget(message: string): Money | undefined {
  const dollarMatch = message.match(/\$\s?(\d[\d,]*(?:\.\d+)?)/);
  if (dollarMatch) {
    return { amount: parseAmount(dollarMatch[1]), currency: "USD" };
  }

  const wordMatch = message.match(/\b(\d[\d,]*(?:\.\d+)?)\s*(?:usd|dollars?|bucks)\b/i);
  if (wordMatch) {
    return { amount: parseAmount(wordMatch[1]), currency: "USD" };
  }

  return undefined;
}

const MONTH_NAMES =
  "January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec";
// Matches a single word that is itself a month name (e.g. "March", "Dec.") so a
// date expression like "from March 10 to March 15" is never read as a place name.
const MONTH_WORD_REGEX = new RegExp(`^(?:${MONTH_NAMES})\\.?$`, "i");

const LOCATION_LEAD_INS = [
  "flying from",
  "flying out of",
  "coming from",
  "traveling from",
  "travelling from",
  "starting from",
  "starting in",
  "based in",
  "from",
];

function extractStartingLocation(message: string): string | undefined {
  for (const leadIn of LOCATION_LEAD_INS) {
    const leadInRegex = new RegExp(`\\b${leadIn.replace(/\s+/g, "\\s+")}\\b`, "i");
    const leadInMatch = leadInRegex.exec(message);
    if (!leadInMatch) continue;

    const after = message.slice(leadInMatch.index + leadInMatch[0].length);
    // Only trust a run of capitalized words right after the lead-in — this
    // avoids mistaking a lowercase verb ("...from visiting the coast") for a place name.
    const captured = after.match(/^\s+([A-Z][a-zA-Z]*(?:\s+[A-Z][a-zA-Z]*){0,2})/);
    if (!captured) continue;

    const firstWord = captured[1].split(/\s+/)[0];
    if (MONTH_WORD_REGEX.test(firstWord)) continue;

    return captured[1].trim();
  }

  return undefined;
}

const DATE_REGEX = new RegExp(
  `\\b(?:${MONTH_NAMES})\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s*\\d{4})?`,
  "gi",
);

function extractTravelDates(message: string): TravelDates | undefined {
  const matches = message.match(DATE_REGEX);
  if (!matches || matches.length < 2) return undefined;

  const [startDate, endDate] = matches;
  return { startDate: startDate.trim(), endDate: endDate.trim() };
}

const INTEREST_KEYWORDS: { pattern: RegExp; label: string }[] = [
  { pattern: /\bsurf(?:ing)?\b/i, label: "surfing" },
  { pattern: /\bbeach(?:es)?\b/i, label: "beaches" },
  { pattern: /\bvolcano(?:es)?\b/i, label: "volcanoes" },
  { pattern: /\bhik(?:e|ing)\b/i, label: "hiking" },
  { pattern: /\bnature\b/i, label: "nature" },
  { pattern: /\b(?:food|culinary|gastronomy)\b/i, label: "food" },
  { pattern: /\bcultur(?:e|al)\b/i, label: "culture" },
  { pattern: /\bhistor(?:y|ical)\b/i, label: "history" },
  { pattern: /\bnightlife\b/i, label: "nightlife" },
  { pattern: /\bcoffee\b/i, label: "coffee" },
  { pattern: /\badventure\b/i, label: "adventure" },
  { pattern: /\brelax(?:ing|ation)?\b/i, label: "relaxation" },
  { pattern: /\bshopping\b/i, label: "shopping" },
  { pattern: /\b(?:wellness|spa)\b/i, label: "wellness" },
  { pattern: /\bfamily\b/i, label: "family" },
];

function extractInterests(message: string): string[] {
  const found: string[] = [];
  for (const { pattern, label } of INTEREST_KEYWORDS) {
    if (pattern.test(message) && !found.includes(label)) {
      found.push(label);
    }
  }
  return found;
}

export function extractTravelInfo(message: string): TravelInfoExtraction {
  const contextUpdate: Partial<TravelerContext> = {};

  const durationDays = extractDurationDays(message);
  if (durationDays !== undefined) contextUpdate.durationDays = durationDays;

  const budget = extractBudget(message);
  if (budget) contextUpdate.budget = budget;

  const startingLocation = extractStartingLocation(message);
  if (startingLocation) contextUpdate.startingLocation = startingLocation;

  const travelDates = extractTravelDates(message);
  if (travelDates) contextUpdate.travelDates = travelDates;

  const newInterests = extractInterests(message);

  return {
    contextUpdate,
    newInterests,
    hasNewInfo: Object.keys(contextUpdate).length > 0 || newInterests.length > 0,
  };
}

function formatList(items: string[]): string {
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;
}

function formatMoney(money: Money): string {
  return money.currency === "USD" ? `$${money.amount}` : `${money.amount} ${money.currency}`;
}

function getNextMissingInfo(context: TravelerContext): string | undefined {
  if (!context.startingLocation) {
    return "Where will you be traveling from?";
  }
  if (!context.durationDays) {
    return "How many days do you have for this trip?";
  }
  if (context.interests.length === 0) {
    return "What kind of experiences are you most interested in — beaches, volcanoes, culture, food?";
  }
  if (!context.budget) {
    return "Do you have a rough budget in mind?";
  }
  if (!context.travelDates) {
    return "Do you know your travel dates yet?";
  }
  return undefined;
}

export function generateAssistantReply(
  extraction: TravelInfoExtraction,
  updatedContext: TravelerContext,
): string {
  const understood: string[] = [];

  if (extraction.contextUpdate.durationDays !== undefined) {
    understood.push(`a ${extraction.contextUpdate.durationDays}-day trip`);
  }
  if (extraction.contextUpdate.startingLocation) {
    understood.push(`that you're traveling from ${extraction.contextUpdate.startingLocation}`);
  }
  if (extraction.contextUpdate.budget) {
    understood.push(`a budget around ${formatMoney(extraction.contextUpdate.budget)}`);
  }
  if (extraction.contextUpdate.travelDates) {
    const { startDate, endDate } = extraction.contextUpdate.travelDates;
    understood.push(`travel dates from ${startDate} to ${endDate}`);
  }
  if (extraction.newInterests.length > 0) {
    understood.push(`your interest in ${formatList(extraction.newInterests)}`);
  }

  const intro =
    understood.length > 0
      ? `Got it — I noted ${formatList(understood)}.`
      : "Thanks for sharing that — I'll keep it in mind.";

  const followUp =
    getNextMissingInfo(updatedContext) ??
    "Want me to suggest a few destinations based on what you've told me so far?";

  return `${intro} ${followUp}`;
}
