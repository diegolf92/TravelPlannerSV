import { destinationCatalog } from "@/lib/destination-catalog";
import type { Money, TravelDates, TravelerContext, TripDetailField } from "@/types/travel";

export type TravelInfoExtraction = {
  contextUpdate: Partial<TravelerContext>;
  newInterests: string[];
  hasNewInfo: boolean;
  /** Set when the traveler declined to answer the pending question ("not sure", "skip"). */
  skippedField?: TripDetailField;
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

// "March 10 to 15" / "Mar 10-15": a range that names the month only once.
const SAME_MONTH_RANGE_REGEX = new RegExp(
  `\\b(${MONTH_NAMES})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?\\s*(?:-|–|to|until|through|till)\\s*(\\d{1,2})(?:st|nd|rd|th)?\\b`,
  "i",
);

function extractTravelDates(message: string): TravelDates | undefined {
  const matches = message.match(DATE_REGEX);
  if (matches && matches.length >= 2) {
    const [startDate, endDate] = matches;
    return { startDate: startDate.trim(), endDate: endDate.trim() };
  }

  const range = message.match(SAME_MONTH_RANGE_REGEX);
  if (range) {
    const month = range[1].charAt(0).toUpperCase() + range[1].slice(1).toLowerCase();
    return { startDate: `${month} ${range[2]}`, endDate: `${month} ${range[3]}` };
  }

  return undefined;
}

// Interest labels are the same vocabulary as Destination.tags in
// lib/destination-catalog.ts, so an extracted interest matches tags directly.
// Each pattern covers common natural phrasings, not just the label itself
// ("party places", "clubs", "going out" → nightlife).
const INTEREST_KEYWORDS: { pattern: RegExp; label: string }[] = [
  { pattern: /\b(?:surf(?:s|ing|er|ers)?|waves|body ?board(?:ing)?)\b/i, label: "surfing" },
  { pattern: /\b(?:beach(?:es)?|coast(?:al|line)?|seaside|ocean|playas?|shore)\b/i, label: "beaches" },
  { pattern: /(?:\bvolcan(?:o|oes|os|ic)\b|\bvolc[aá]n(?:es)?(?![\p{L}])|\bcraters?\b)/iu, label: "volcanoes" },
  { pattern: /\b(?:hik(?:e|es|ing|er|ers)|trek(?:s|king)?|trails?|senderismo)\b/i, label: "hiking" },
  // Waterfalls are their own interest rather than generic "nature", so a
  // waterfall request ranks waterfall places first instead of every nature spot.
  {
    pattern: /\b(?:water ?falls?|cascades?|cascadas?|chorros?|saltos? de agua)\b/i,
    label: "waterfalls",
  },
  {
    pattern: /(?:\b(?:nature|natural parks?|national parks?|wildlife|forests?|jungle|rainforest|outdoors|bird ?watching|scenery|landscapes?|mountains?)\b|\bmonta[ñn]as?(?![\p{L}]))/iu,
    label: "nature",
  },
  {
    pattern: /\b(?:food|foodie|culinary|gastronom(?:y|ic)|cuisine|restaurants?|eat(?:ing)?|pupusas?|street food|local dishes)\b/i,
    label: "food",
  },
  { pattern: /\b(?:cultur(?:e|al)|museums?|art|arts|traditions?|traditional|colonial|architecture)\b/i, label: "culture" },
  { pattern: /\b(?:histor(?:y|ic|ical)|ruins|archa?eolog(?:y|ical)|mayan?|heritage|pyramids?)\b/i, label: "history" },
  {
    pattern: /\b(?:night ?life|part(?:y|ies|ying)|clubs?|clubbing|night ?clubs?|bars?|pubs?|cocktails?|beers?|danc(?:e|ing)|nights? out|live music|djs?)\b/i,
    label: "nightlife",
  },
  { pattern: /\b(?:coffee|caf[eé]s?|fincas?|coffee farms?|plantations?)\b/i, label: "coffee" },
  {
    pattern: /\b(?:adventur(?:e|es|ous)|thrills?|adrenaline|zip ?-?lin(?:e|es|ing)|canopy tours?|kayak(?:s|ing)?|rafting|paraglid(?:e|ing)|extreme)\b/i,
    label: "adventure",
  },
  { pattern: /\b(?:relax(?:ed|ing|ation)?|chill(?:ed|ing)?|laid[- ]back|unwind|peaceful|quiet|slow pace)\b/i, label: "relaxation" },
  { pattern: /\b(?:shopping|markets?|souvenirs?|handicrafts?|crafts?|malls?)\b/i, label: "shopping" },
  { pattern: /\b(?:wellness|spas?|yoga|hot springs?|thermal (?:pools?|baths?|springs?)|massages?)\b/i, label: "wellness" },
  { pattern: /\b(?:family|families|kids|children|child|toddlers?|my (?:son|daughter))\b/i, label: "family" },
  { pattern: /\b(?:lakes?|lagoons?|lagunas?|lagos?)\b/i, label: "lakes" },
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

// ── Short answers to the question Kai just asked ───────────────────────────
// When Kai has asked for one trip detail, the next message is often just the
// answer ("usa", "5", "800"). These parsers only run for that pending field,
// and only when the normal patterns above found nothing for it.

/** "not sure", "skip", "no idea"… — the traveler doesn't want to answer right now. */
const DECLINE_REGEX =
  /^(?:(?:i\s+)?(?:don'?t|do\s+not)\s+know(?:\s+yet)?|not\s+sure(?:\s+yet)?|no\s+idea|no\s+clue|idk|dunno|skip(?:\s+(?:it|this|that))?|not\s+yet|no|nope|later|maybe\s+later|n\/?a|none|undecided|(?:i\s+)?haven'?t\s+decided(?:\s+yet)?|(?:i'?m\s+)?flexible)[\s.!]*$/i;

const COUNTRY_ALIASES: Record<string, string> = {
  usa: "United States",
  us: "United States",
  "u s": "United States",
  "u s a": "United States",
  "united states": "United States",
  "united states of america": "United States",
  america: "United States",
  states: "United States",
  uk: "United Kingdom",
  "united kingdom": "United Kingdom",
  "great britain": "United Kingdom",
  britain: "United Kingdom",
  uae: "United Arab Emirates",
};

function normalizeText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[.,]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Places in El Salvador are where the traveler is going, not where they're
// coming from — so they're never taken as an origin answer.
const SALVADORAN_PLACES: string[] = Array.from(
  new Set(
    [
      "el salvador",
      "salvador",
      "san salvador",
      "comalapa",
      ...destinationCatalog.flatMap((d) => [
        d.name.replace(/\(.*?\)/g, ""),
        ...d.location.split(/[/(),]/),
      ]),
    ]
      .map(normalizeText)
      .filter((place) => place.length >= 4),
  ),
);

function isSalvadoranPlace(text: string): boolean {
  const normalized = normalizeText(text);
  return SALVADORAN_PLACES.some(
    (place) =>
      normalized.includes(place) || (normalized.length >= 4 && place.includes(normalized)),
  );
}

const NOT_A_PLACE = new Set([
  "yes", "yeah", "yep", "ok", "okay", "sure", "thanks", "thank you", "hi", "hello", "hey", "cool", "great", "nice",
]);

// Words that appear in sentences and questions but not in place names — an
// answer containing any of them isn't a bare place name.
const SENTENCE_WORDS = new Set([
  "i", "me", "my", "you", "your", "we", "our", "it", "this", "that", "there", "here",
  "what", "which", "how", "where", "when", "why", "who",
  "is", "are", "am", "was", "be", "do", "does", "can", "could", "would", "should", "will",
  "want", "wanna", "like", "love", "need", "have", "has", "recommend", "suggest", "show", "tell",
  "think", "know", "go", "going", "visit", "see", "help", "please", "any", "some", "something",
  "anything", "best", "good", "about", "maybe", "trip", "plan",
]);

const SMALL_WORDS = new Set(["of", "and", "de", "del", "da", "do"]);

function titleCase(text: string): string {
  return text
    .split(/\s+/)
    .map((word, i) =>
      i > 0 && SMALL_WORDS.has(word.toLowerCase())
        ? word.toLowerCase()
        : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase(),
    )
    .join(" ");
}

/** "usa", "I'm from miami", "london, uk" → a place name; undefined if it doesn't look like one. */
function parseOriginAnswer(message: string): string | undefined {
  if (message.includes("?")) return undefined;

  const text = message
    .trim()
    .replace(/[.!?]+$/, "")
    .replace(/\s+please$/i, "")
    .replace(/^(?:(?:i'?m|i am|we'?re|we are)\s+)?(?:(?:flying|coming|traveling|travelling|leaving|departing)\s+)?(?:from|out of)\s+/i, "")
    .replace(/^(?:i|we)\s+live\s+in\s+/i, "")
    .replace(/^(?:i'?m|i am|we'?re|we are)\s+(?:based\s+)?in\s+/i, "")
    .replace(/^(?:based|living)\s+in\s+/i, "")
    .replace(/^(?:my\s+)?(?:origin|home\s*town|home|city|country)\s+(?:is\s+)?/i, "")
    .replace(/^the\s+/i, "")
    .trim();

  if (!text || text.split(/\s+/).length > 4) return undefined;
  if (!/^[\p{L}][\p{L}\s.,'’-]*$/u.test(text)) return undefined;

  const key = normalizeText(text);
  if (NOT_A_PLACE.has(key)) return undefined;
  if (key.split(" ").some((word) => SENTENCE_WORDS.has(word))) return undefined;
  const alias = COUNTRY_ALIASES[key];
  if (alias) return alias;
  if (isSalvadoranPlace(text)) return undefined;

  return text
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => COUNTRY_ALIASES[normalizeText(part)] ?? titleCase(part))
    .join(", ");
}

/** "5", "about 5", "5 nights", "five" → a number of days. */
function parseDurationAnswer(message: string): number | undefined {
  const match = message
    .trim()
    .match(/^(?:about|around|maybe|probably|roughly|like|just)?\s*(\d{1,3}|[a-z]+)\s*(?:days?|nights?)?[\s.!]*$/i);
  if (!match) return undefined;
  const raw = match[1].toLowerCase();
  const value = /^\d+$/.test(raw) ? parseInt(raw, 10) : WORD_NUMBERS[raw];
  return value && value >= 1 && value <= 90 ? value : undefined;
}

/** "800", "around 1,200", "1.5k total" → a USD budget. */
function parseBudgetAnswer(message: string): Money | undefined {
  const match = message
    .trim()
    .match(
      /^(?:about|around|roughly|maybe|like|under|up\s+to|max(?:imum)?)?\s*\$?\s*(\d[\d,]*(?:\.\d+)?)\s*(k)?\s*(?:usd|dollars?|bucks)?\s*(?:total|in\s+total|per\s+person|for\s+the\s+trip)?[\s.!]*$/i,
    );
  if (!match) return undefined;
  const amount = parseAmount(match[1]) * (match[2] ? 1000 : 1);
  return amount > 0 ? { amount, currency: "USD" } : undefined;
}

export type ExtractionOptions = {
  /**
   * The trip detail Kai asked for in its previous reply, if any. A short
   * answer like "usa" or "5" is then read as the answer to that question.
   */
  pendingField?: TripDetailField;
};

function hasField(contextUpdate: Partial<TravelerContext>, interests: string[], field: TripDetailField): boolean {
  return field === "interests" ? interests.length > 0 : contextUpdate[field] !== undefined;
}

export function extractTravelInfo(message: string, options: ExtractionOptions = {}): TravelInfoExtraction {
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

  const { pendingField } = options;
  let skippedField: TripDetailField | undefined;

  if (pendingField && !hasField(contextUpdate, newInterests, pendingField)) {
    const foundAnything = Object.keys(contextUpdate).length > 0 || newInterests.length > 0;

    if (!foundAnything && DECLINE_REGEX.test(message.trim())) {
      skippedField = pendingField;
    } else if (pendingField === "startingLocation" && !foundAnything) {
      // A bare place name only counts as an origin when nothing else (an
      // interest, a date, a number) was recognized in the message.
      const origin = parseOriginAnswer(message);
      if (origin) contextUpdate.startingLocation = origin;
    } else if (pendingField === "durationDays") {
      const days = parseDurationAnswer(message);
      if (days !== undefined) contextUpdate.durationDays = days;
    } else if (pendingField === "budget") {
      const answer = parseBudgetAnswer(message);
      if (answer) contextUpdate.budget = answer;
    }
  }

  return {
    contextUpdate,
    newInterests,
    hasNewInfo: Object.keys(contextUpdate).length > 0 || newInterests.length > 0,
    skippedField,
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

const FIELD_ORDER: TripDetailField[] = ["startingLocation", "durationDays", "interests", "budget", "travelDates"];

const QUESTIONS: Record<TripDetailField, string> = {
  startingLocation: "Where will you be traveling from?",
  durationDays: "How many days do you have for this trip?",
  interests: "What kind of experiences are you most interested in — beaches, volcanoes, culture, food?",
  budget: "Do you have a rough budget in mind?",
  travelDates: "Do you know your travel dates yet?",
};

// Shown when a reply to the question couldn't be understood, so the traveler
// isn't just asked the identical question again.
const ANSWER_HINTS: Record<TripDetailField, string> = {
  startingLocation: "A city or country is enough, like “Miami” or “Canada” — or say “skip”.",
  durationDays: "A number of days is enough, like “5 days” — or say “skip”.",
  interests: "For example “beaches and nightlife” or “volcanoes and coffee”.",
  budget: "A rough total like “$800” is fine — or say “skip”.",
  travelDates: "Something like “March 10 to 15” works — or say “skip”.",
};

function isFieldMissing(context: TravelerContext, field: TripDetailField): boolean {
  switch (field) {
    case "startingLocation":
      return !context.startingLocation;
    case "durationDays":
      return !context.durationDays;
    case "interests":
      return context.interests.length === 0;
    case "budget":
      return !context.budget;
    case "travelDates":
      return !context.travelDates;
  }
}

/**
 * The trip detail Kai asks about next: the first one still missing that the
 * traveler hasn't chosen to skip. Kai's reply always asks exactly this, so
 * evaluated on the context *before* a message, it's the question that
 * message is answering.
 */
export function getNextMissingField(context: TravelerContext): TripDetailField | undefined {
  const skipped = new Set(context.skippedQuestions ?? []);
  return FIELD_ORDER.find((field) => !skipped.has(field) && isFieldMissing(context, field));
}

function getNextMissingInfo(context: TravelerContext): string | undefined {
  const field = getNextMissingField(context);
  return field ? QUESTIONS[field] : undefined;
}

function formatOrigin(place: string): string {
  return /^united\s/i.test(place) ? `the ${place}` : place;
}

export type AssistantReplyOptions = {
  /**
   * Set when the caller re-ranked destination suggestions after this message,
   * so the reply can say so instead of offering to suggest destinations.
   */
  suggestionCount?: number;
  /**
   * How many of those suggestions match the traveler's stated interests.
   * Set only when the traveler has interests; lets the reply be honest about
   * matches versus general ideas added to fill the list.
   */
  matchingCount?: number;
  /** The question this message was answering, if any (see ExtractionOptions). */
  pendingField?: TripDetailField;
};

function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

function describeSuggestions(
  suggestionCount: number,
  matchingCount: number | undefined,
  interests: string[],
): string {
  if (suggestionCount === 0) {
    return "I don't have new places to suggest beyond the ones you've already reviewed.";
  }
  if (matchingCount === undefined || interests.length === 0) {
    return `I've updated your suggestions — ${plural(suggestionCount, "place fits", "places fit")} so far.`;
  }
  const interestList = formatList(interests);
  const general = suggestionCount - matchingCount;
  if (matchingCount === 0) {
    return `I don't have places in my catalog that match your interest in ${interestList} yet, so I've added ${plural(general, "general idea")}, marked as not a direct match.`;
  }
  const extra =
    general > 0 ? ` I also added ${plural(general, "general idea")}, marked as not a direct match.` : "";
  return `I've updated your suggestions — ${plural(matchingCount, "place matches", "places match")} your interest in ${interestList}.${extra}`;
}

export function generateAssistantReply(
  extraction: TravelInfoExtraction,
  updatedContext: TravelerContext,
  options: AssistantReplyOptions = {},
): string {
  const understood: string[] = [];

  if (extraction.contextUpdate.durationDays !== undefined) {
    understood.push(`a ${extraction.contextUpdate.durationDays}-day trip`);
  }
  if (extraction.contextUpdate.startingLocation) {
    understood.push(`that you're traveling from ${formatOrigin(extraction.contextUpdate.startingLocation)}`);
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

  const { suggestionCount, matchingCount, pendingField } = options;
  const nextField = getNextMissingField(updatedContext);
  let missingInfoQuestion = getNextMissingInfo(updatedContext);

  let intro: string;
  if (understood.length > 0) {
    intro = `Got it — I noted ${formatList(understood)}.`;
  } else if (extraction.skippedField) {
    intro = "No problem — we can leave that for later.";
  } else if (pendingField && nextField === pendingField) {
    // The traveler replied to the question but Kai couldn't read an answer:
    // say so and show what kind of answer works, instead of repeating itself.
    intro = "Sorry, I didn't catch that.";
    missingInfoQuestion = `${QUESTIONS[pendingField]} ${ANSWER_HINTS[pendingField]}`;
  } else {
    intro = "Thanks for sharing that — I'll keep it in mind.";
  }

  if (suggestionCount !== undefined) {
    const suggestionNote = describeSuggestions(suggestionCount, matchingCount, updatedContext.interests);
    const followUp =
      missingInfoQuestion ?? "Approve the ones you like and I'll help you organize them into days.";
    return `${intro} ${suggestionNote} ${followUp}`;
  }

  const followUp =
    missingInfoQuestion ??
    "Want me to suggest a few destinations based on what you've told me so far?";

  return `${intro} ${followUp}`;
}
