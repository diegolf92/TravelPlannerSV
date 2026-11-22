// Text normalization that keeps a map back to the original string, so a
// match found in normalized text can be cut out of the original verbatim.

/** Lowercase, accents removed, anything that isn't a letter or digit becomes a space. */
export function normalizeTerm(value: string): string {
  return normalizeWithMap(value).text.replace(/ +/g, " ").trim();
}

export type NormalizedText = {
  /** Normalized text (same rules as normalizeTerm, but spaces are not collapsed). */
  text: string;
  /** For every character of `text`, the index of the original character it came from. */
  map: number[];
};

const COMBINING_MARKS = /[̀-ͯ]/g;

export function normalizeWithMap(original: string): NormalizedText {
  let text = "";
  const map: number[] = [];
  for (let i = 0; i < original.length; i++) {
    const decomposed = original[i].normalize("NFD").replace(COMBINING_MARKS, "").toLowerCase();
    for (const ch of decomposed) {
      text += /[a-z0-9]/.test(ch) ? ch : " ";
      map.push(i);
    }
    // A lone combining mark (already-decomposed input) contributes nothing.
  }
  return { text, map };
}

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Regex for a normalized term inside normalized text: whole words only, any
 * run of spaces between words ("El  Tunco", "Apaneca-Ilamatepec").
 */
export function termPattern(term: string): RegExp {
  const body = term.split(" ").filter(Boolean).map(escapeRegExp).join(" +");
  return new RegExp(`(?<![a-z0-9])${body}(?![a-z0-9])`, "g");
}
