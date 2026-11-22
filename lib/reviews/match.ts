import type { Destination } from "@/types/travel";
import { CURATED_ALIASES, DISCOVERED_ALIASES, EXCLUDED_TERMS, MIN_TERM_LENGTH, NEGATIVE_CUES } from "./aliases";
import { normalizeTerm, normalizeWithMap, termPattern } from "./text";
import type { MatchKind } from "./types";

/** A normalized phrase that, found in a narrative, refers to one verified KAI place. */
export type MatchTerm = {
  term: string;
  destinationId: string;
  kind: MatchKind;
  pattern: RegExp;
};

/** A place mention found in a narrative (original-text offsets, end exclusive). */
export type Mention = {
  destinationId: string;
  start: number;
  end: number;
  term: string;
  kind: MatchKind;
};

// "volcán de Izalco" ↔ "volcán Izalco", "lago de Güija" ↔ "lago Güija"…
const FEATURE_WORDS = ["volcan", "lago", "laguna", "cerro", "playa", "cascada", "cascadas", "salto", "termales"];

function nameVariants(normalizedName: string): string[] {
  const variants: string[] = [];
  // "Tehuacán (El Salvador)" → "tehuacan"; "El Zonte (Bitcoin Beach)" → "el zonte".
  const withoutParenthetical = normalizeTerm(normalizedName.replace(/\(.*?\)/g, " "));
  if (withoutParenthetical && withoutParenthetical !== normalizedName) variants.push(withoutParenthetical);

  for (const base of [normalizedName, ...variants]) {
    const words = base.split(" ");
    if (!FEATURE_WORDS.includes(words[0]) || words.length < 2) continue;
    if (words[1] === "de" && words.length > 2) variants.push([words[0], ...words.slice(2)].join(" "));
    else if (words[1] !== "de") variants.push([words[0], "de", ...words.slice(1)].join(" "));
  }
  return variants;
}

const KIND_PRIORITY: Record<MatchKind, number> = { alias: 0, name: 1, variant: 2 };

/**
 * Every phrase that may identify a verified place. A phrase that would point
 * at two different places is resolved in favour of a curated place, or of
 * the same-named record in the same department; otherwise it is dropped as
 * ambiguous rather than guessed.
 */
export function buildMatchTerms(places: Destination[]): MatchTerm[] {
  const byTerm = new Map<string, { place: Destination; kind: MatchKind }[]>();
  const add = (raw: string, place: Destination, kind: MatchKind) => {
    const term = normalizeTerm(raw);
    if (term.length < MIN_TERM_LENGTH) return;
    // Hand-reviewed aliases are trusted; names and variants go through the exclusion list.
    if (kind !== "alias" && EXCLUDED_TERMS.has(term)) return;
    const list = byTerm.get(term) ?? [];
    if (!list.some((entry) => entry.place.id === place.id)) list.push({ place, kind });
    byTerm.set(term, list);
  };

  for (const place of places) {
    const name = normalizeTerm(place.name);
    add(place.name, place, "name");
    for (const variant of nameVariants(name)) add(variant, place, "variant");
    const aliases = place.provenance === "discovered" ? DISCOVERED_ALIASES[name] : CURATED_ALIASES[place.id];
    for (const alias of aliases ?? []) add(alias, place, "alias");
  }

  const terms: MatchTerm[] = [];
  for (const [term, entries] of byTerm) {
    let chosen = entries;
    if (entries.length > 1) {
      const curated = entries.filter((e) => e.place.provenance !== "discovered");
      if (curated.length === 1) {
        chosen = curated;
      } else {
        // Duplicate records of one place (same name, same department) are fine: take the first id.
        const first = entries[0].place;
        const samePlace = entries.every(
          (e) => normalizeTerm(e.place.name) === normalizeTerm(first.name) && e.place.department === first.department,
        );
        if (!samePlace) continue; // ambiguous — never guess
        chosen = [...entries].sort((a, b) => a.place.id.localeCompare(b.place.id)).slice(0, 1);
      }
    }
    const best = [...chosen].sort((a, b) => KIND_PRIORITY[a.kind] - KIND_PRIORITY[b.kind])[0];
    terms.push({ term, destinationId: best.place.id, kind: best.kind, pattern: termPattern(term) });
  }
  // Longest first, so "volcán de Izalco" wins over "Izalco" at the same spot.
  return terms.sort((a, b) => b.term.length - a.term.length || a.term.localeCompare(b.term));
}

/**
 * Finds verified-place mentions in a narrative. Overlapping matches resolve
 * to the longest phrase; each place is reported once (its first mention).
 */
export function findMentions(text: string, terms: MatchTerm[]): Mention[] {
  const { text: normalized, map } = normalizeWithMap(text);
  const found: { start: number; end: number; term: MatchTerm }[] = [];
  for (const term of terms) {
    term.pattern.lastIndex = 0;
    for (const m of normalized.matchAll(term.pattern)) {
      found.push({ start: m.index, end: m.index + m[0].length, term });
    }
  }
  found.sort((a, b) => b.end - b.start - (a.end - a.start) || a.start - b.start);

  const taken: { start: number; end: number }[] = [];
  const mentions: Mention[] = [];
  for (const f of found) {
    if (taken.some((t) => f.start < t.end && t.start < f.end)) continue;
    taken.push(f);
    if (mentions.some((m) => m.destinationId === f.term.destinationId)) continue;
    mentions.push({
      destinationId: f.term.destinationId,
      start: map[f.start],
      end: map[f.end - 1] + 1,
      term: f.term.term,
      kind: f.term.kind,
    });
  }
  return mentions.sort((a, b) => a.start - b.start);
}

/** True when a sentence frames its place negatively ("nunca ha ido a…", "evita…"). */
export function isNegativeContext(sentence: string): boolean {
  const normalized = ` ${normalizeTerm(sentence)} `;
  return NEGATIVE_CUES.some((cue) => normalized.includes(` ${cue} `));
}
