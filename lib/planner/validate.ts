import { DEPARTMENTS } from "@/lib/discovery/geo";
import { getAllPlaces } from "@/lib/places/registry";
import type { PerspectiveFilter } from "@/lib/reviews/select";
import {
  AREAS,
  INTERESTS,
  type Interest,
  type PlannerContextUpdate,
  type PlannerItineraryAction,
  type PlannerPick,
  type PlannerResponse,
  type PlannerSearchUpdate,
  type PriceCeiling,
  type SearchMode,
  type SearchVibe,
} from "./types";
import type { DestinationArea } from "@/types/travel";

// Ids of places KAI knows, refreshed per parse (see parsePlannerResponse).
let knownIds = new Set<string>();
const INTEREST_SET = new Set<string>(INTERESTS);
const AREA_SET = new Set<string>(AREAS);

export type ParsedPlannerResponse =
  | { ok: true; response: PlannerResponse; droppedIds: string[] }
  | { ok: false; error: string };

/** Finds the JSON object in a model's text output (bare, fenced, or after reasoning). */
export function extractJsonObject(text: string): string | undefined {
  const withoutReasoning = text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  const fenced = withoutReasoning.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1] : withoutReasoning;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end <= start) return undefined;
  return candidate.slice(start, end + 1);
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function cleanString(value: unknown, maxLength: number): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim().replace(/\s+/g, " ");
  return trimmed ? trimmed.slice(0, maxLength) : undefined;
}

function interestList(value: unknown): Interest[] {
  if (!Array.isArray(value)) return [];
  return Array.from(
    new Set(
      value
        .filter((v): v is string => typeof v === "string")
        .map((v) => v.trim().toLowerCase())
        .filter((v): v is Interest => INTEREST_SET.has(v)),
    ),
  );
}

function areaList(value: unknown): DestinationArea[] {
  if (!Array.isArray(value)) return [];
  return Array.from(
    new Set(value.filter((v): v is DestinationArea => typeof v === "string" && AREA_SET.has(v))),
  );
}

/** Keeps catalog ids; records anything else so invented places are visible in logs/tests. */
function idList(value: unknown, dropped: string[]): string[] {
  if (!Array.isArray(value)) return [];
  const ids: string[] = [];
  for (const v of value) {
    if (typeof v !== "string") continue;
    if (knownIds.has(v)) {
      if (!ids.includes(v)) ids.push(v);
    } else {
      dropped.push(v);
    }
  }
  return ids;
}

/** undefined (absent) = unchanged; null = clear; otherwise a valid value or undefined if invalid. */
function optionalNullable<T>(record: Record<string, unknown>, key: string, parse: (v: unknown) => T | undefined) {
  if (!(key in record) || record[key] === undefined) return undefined;
  if (record[key] === null) return null;
  return parse(record[key]);
}

const positiveInt = (max: number) => (v: unknown) =>
  typeof v === "number" && Number.isFinite(v) && v >= 1 && v <= max ? Math.round(v) : undefined;

const CLEARABLE_CONTEXT_FIELDS = [
  "startingLocation",
  "durationDays",
  "budgetUsd",
  "travelDates",
  "travelersCount",
] as const;

/**
 * Trip details from the model. A `null` value is treated as "unchanged":
 * models often emit null for fields the traveler never mentioned, and
 * treating that as "remove it" would silently erase details given earlier.
 * Removing a detail requires listing it in `clear`.
 */
function parseContext(value: unknown): PlannerContextUpdate {
  if (!isRecord(value)) return {};
  const context: PlannerContextUpdate = {};
  const set = <T>(v: T | null | undefined) => (v === null ? undefined : v);
  const origin = set(optionalNullable(value, "startingLocation", (v) => cleanString(v, 80)));
  if (origin !== undefined) context.startingLocation = origin;
  const days = set(optionalNullable(value, "durationDays", positiveInt(120)));
  if (days !== undefined) context.durationDays = days;
  const budget = set(optionalNullable(value, "budgetUsd", positiveInt(1_000_000)));
  if (budget !== undefined) context.budgetUsd = budget;
  const travelers = set(optionalNullable(value, "travelersCount", positiveInt(50)));
  if (travelers !== undefined) context.travelersCount = travelers;
  const dates = set(
    optionalNullable(value, "travelDates", (v) => {
      if (!isRecord(v)) return undefined;
      const start = cleanString(v.start, 40);
      const end = cleanString(v.end, 40);
      return start && end ? { start, end } : undefined;
    }),
  );
  if (dates !== undefined) context.travelDates = dates;

  if (Array.isArray(value.clear)) {
    for (const field of CLEARABLE_CONTEXT_FIELDS) {
      if (value.clear.includes(field)) context[field] = null;
    }
  }
  return context;
}

function parseSearch(value: unknown, dropped: string[]): PlannerSearchUpdate {
  const record = isRecord(value) ? value : {};
  const mode: SearchMode =
    record.mode === "new" || record.mode === "refine" || record.mode === "keep" ? record.mode : "keep";
  const search: PlannerSearchUpdate = {
    mode,
    interests: interestList(record.interests),
    excludeInterests: interestList(record.excludeInterests),
    excludeDestinationIds: idList(record.excludeDestinationIds, dropped),
    areas: areaList(record.areas),
  };
  const near = optionalNullable(record, "nearDestinationId", (v) => {
    if (typeof v === "string" && knownIds.has(v)) return v;
    if (typeof v === "string") dropped.push(v);
    return undefined;
  });
  if (near !== undefined) search.nearDestinationId = near;
  const vibe = optionalNullable(record, "vibe", (v) => (v === "quiet" || v === "lively" ? (v as SearchVibe) : undefined));
  if (vibe !== undefined) search.vibe = vibe;
  const price = optionalNullable(record, "maxPriceLevel", (v) =>
    v === "low" || v === "moderate" ? (v as PriceCeiling) : undefined,
  );
  if (price !== undefined) search.maxPriceLevel = price;
  const summary = cleanString(record.summary, 80);
  if (summary) search.summary = summary;
  return search;
}

function parsePicks(value: unknown, dropped: string[]): PlannerPick[] {
  if (!Array.isArray(value)) return [];
  const picks: PlannerPick[] = [];
  for (const item of value) {
    if (!isRecord(item) || typeof item.id !== "string") continue;
    if (!knownIds.has(item.id)) {
      dropped.push(item.id);
      continue;
    }
    if (picks.some((p) => p.id === item.id)) continue;
    picks.push({ id: item.id, reason: cleanString(item.reason, 160) ?? "" });
  }
  return picks;
}

function parseItinerary(value: unknown, dropped: string[]): PlannerItineraryAction {
  if (!isRecord(value)) return { action: "none", destinationIds: [] };
  const action =
    value.action === "build" || value.action === "add" || value.action === "remove" ? value.action : "none";
  return { action, destinationIds: idList(value.destinationIds, dropped) };
}

/** Local Perspectives hand-off: a known mode, and for "region" a real department. */
export function parsePerspectives(value: unknown): PerspectiveFilter | null {
  if (!isRecord(value)) return null;
  const named = typeof value.department === "string" ? value.department.trim() : "";
  const department = DEPARTMENTS.find((d) => d === named);
  if (value.mode === "region") return department ? { mode: "region", department } : { mode: "surprise" };
  if (value.mode === "surprise" || value.mode === "beyond-capital") return { mode: value.mode };
  return null;
}

/**
 * Validates a model's output against the planner contract. Unknown
 * vocabulary is dropped; destination ids not in the catalog are dropped and
 * reported, so the planner can never introduce places that don't exist.
 * Fails only when there's no usable JSON or no reply text.
 */
export function parsePlannerResponse(text: string, extraKnownIds: string[] = []): ParsedPlannerResponse {
  // Known = curated + imported places, plus places already in this traveler's plan
  // (e.g. discovered live this session) that the request referenced.
  knownIds = new Set([...getAllPlaces().map((d) => d.id), ...extraKnownIds]);
  const json = extractJsonObject(text);
  if (!json) return { ok: false, error: "no JSON object in model output" };

  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return { ok: false, error: "model output is not valid JSON" };
  }
  if (!isRecord(raw)) return { ok: false, error: "model output is not a JSON object" };

  const reply = cleanString(raw.reply, 1200);
  if (!reply) return { ok: false, error: "model output has no reply" };

  const dropped: string[] = [];
  const preferencesRecord = isRecord(raw.preferences) ? raw.preferences : {};

  const response: PlannerResponse = {
    context: parseContext(raw.context),
    preferences: {
      addInterests: interestList(preferencesRecord.addInterests),
      removeInterests: interestList(preferencesRecord.removeInterests),
      avoid: interestList(preferencesRecord.avoid),
      unavoid: interestList(preferencesRecord.unavoid),
    },
    search: parseSearch(raw.search, dropped),
    picks: parsePicks(raw.picks, dropped),
    itinerary: parseItinerary(raw.itinerary, dropped),
    reply,
    followUpQuestion: cleanString(raw.followUpQuestion, 300) ?? null,
    perspectives: parsePerspectives(raw.perspectives),
  };

  return { ok: true, response, droppedIds: dropped };
}
