// Import-time curation: turns raw dataset rows into a balanced, deduplicated
// set of perspectives. Pure and deterministic (no randomness, no clock).
import type { Destination } from "@/types/travel";
import { extractExcerpt } from "./excerpt";
import { findMentions, isNegativeContext, type MatchTerm } from "./match";
import type { Perspective, PersonaContext } from "./types";

/** The dataset fields the importer reads (a subset of the 25 published fields). */
export type PersonaRow = {
  rowIndex: number;
  uuid: string;
  travel_persona: string;
  age: number;
  sex: string;
  occupation: string;
  municipality: string;
  department: string;
  area: string;
};

/** 32-bit FNV-1a: a stable, seedless ordering key. */
export function stableHash(value: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export type ExtractStats = { mentions: number; negativeSkipped: number };

/** Every usable perspective in one row: one per verified place mentioned positively. */
export function perspectivesFromRow(row: PersonaRow, terms: MatchTerm[], stats?: ExtractStats): Perspective[] {
  const persona: PersonaContext = {
    age: row.age,
    sex: row.sex,
    occupation: row.occupation,
    municipality: row.municipality,
    department: row.department,
    area: row.area,
  };
  const results: Perspective[] = [];
  for (const mention of findMentions(row.travel_persona, terms)) {
    if (stats) stats.mentions++;
    const excerpt = extractExcerpt(row.travel_persona, mention.start, mention.end);
    if (isNegativeContext(excerpt.text)) {
      if (stats) stats.negativeSkipped++;
      continue;
    }
    results.push({
      id: `${row.uuid}:${mention.destinationId}`,
      rowIndex: row.rowIndex,
      uuid: row.uuid,
      persona,
      destinationId: mention.destinationId,
      excerpt: excerpt.text,
      excerptStart: excerpt.start,
      excerptEnd: excerpt.end,
      mentionStart: excerpt.mentionStart,
      mentionEnd: excerpt.mentionEnd,
      ...(excerpt.truncatedStart ? { truncatedStart: true } : {}),
      ...(excerpt.truncatedEnd ? { truncatedEnd: true } : {}),
      match: { kind: mention.kind, term: mention.term },
    });
  }
  return results;
}

export type CurateOptions = {
  /** How many perspectives to keep in total. */
  target: number;
  /** At most this many perspectives per place, so famous places don't dominate. */
  maxPerDestination: number;
  /** At most this many perspectives from one dataset row. */
  maxPerRow: number;
};

export const DEFAULT_CURATE_OPTIONS: CurateOptions = { target: 480, maxPerDestination: 8, maxPerRow: 2 };

/**
 * Deduplicates candidates and picks a balanced subset: round-robin over the
 * personas' departments; within a department, the candidate whose place
 * (and kind of place) has been picked least so far. Deterministic.
 */
export function curatePerspectives(
  candidates: Perspective[],
  placesById: Map<string, Destination>,
  options: CurateOptions = DEFAULT_CURATE_OPTIONS,
): Perspective[] {
  // Dedupe by id and by identical excerpt for the same place; drop unverifiable places.
  const seen = new Set<string>();
  const unique: Perspective[] = [];
  for (const c of candidates) {
    if (!placesById.has(c.destinationId)) continue;
    const textKey = `${c.destinationId}|${c.excerpt}`;
    if (seen.has(c.id) || seen.has(textKey)) continue;
    seen.add(c.id);
    seen.add(textKey);
    unique.push(c);
  }

  const queues = new Map<string, Perspective[]>();
  for (const c of [...unique].sort((a, b) => stableHash(a.id) - stableHash(b.id) || a.id.localeCompare(b.id))) {
    const queue = queues.get(c.persona.department) ?? [];
    queue.push(c);
    queues.set(c.persona.department, queue);
  }
  const departments = [...queues.keys()].sort((a, b) => a.localeCompare(b));

  const perDestination = new Map<string, number>();
  const perKind = new Map<string, number>();
  const perRow = new Map<number, number>();
  const kindOf = (c: Perspective) => placesById.get(c.destinationId)?.kind ?? placesById.get(c.destinationId)?.categories[0] ?? "other";
  const eligible = (c: Perspective) =>
    (perDestination.get(c.destinationId) ?? 0) < options.maxPerDestination &&
    (perRow.get(c.rowIndex) ?? 0) < options.maxPerRow;

  const picked: Perspective[] = [];
  let progress = true;
  while (picked.length < options.target && progress) {
    progress = false;
    for (const department of departments) {
      if (picked.length >= options.target) break;
      const queue = queues.get(department)!;
      let bestIndex = -1;
      let bestScore: [number, number] = [Infinity, Infinity];
      for (let i = 0; i < queue.length; i++) {
        const c = queue[i];
        if (!eligible(c)) continue;
        const score: [number, number] = [perDestination.get(c.destinationId) ?? 0, perKind.get(kindOf(c)) ?? 0];
        if (score[0] < bestScore[0] || (score[0] === bestScore[0] && score[1] < bestScore[1])) {
          bestScore = score;
          bestIndex = i;
        }
      }
      if (bestIndex === -1) continue;
      const [c] = queue.splice(bestIndex, 1);
      picked.push(c);
      perDestination.set(c.destinationId, (perDestination.get(c.destinationId) ?? 0) + 1);
      perKind.set(kindOf(c), (perKind.get(kindOf(c)) ?? 0) + 1);
      perRow.set(c.rowIndex, (perRow.get(c.rowIndex) ?? 0) + 1);
      progress = true;
    }
  }
  return picked.sort((a, b) => a.rowIndex - b.rowIndex || a.destinationId.localeCompare(b.destinationId));
}
