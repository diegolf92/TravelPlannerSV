// Cuts the sentence around a mention out of a narrative, verbatim.

export type Excerpt = {
  /** Exactly text.slice(start, end). */
  text: string;
  start: number;
  end: number;
  /** The mention, relative to the excerpt. */
  mentionStart: number;
  mentionEnd: number;
  /** True when the sentence was longer than the limit and had to be cut. */
  truncatedStart: boolean;
  truncatedEnd: boolean;
};

export const MAX_EXCERPT_LENGTH = 320;

const SENTENCE_END = /[.!?…]/;

/** Start of the sentence containing `index` (after the previous ". ", "! ", "? " or newline). */
function sentenceStart(text: string, index: number): number {
  for (let i = index - 1; i > 0; i--) {
    if (text[i] === "\n") return i + 1;
    if (/\s/.test(text[i]) && SENTENCE_END.test(text[i - 1])) return i + 1;
  }
  return 0;
}

/** End (exclusive) of the sentence containing `index`, including its final punctuation. */
function sentenceEnd(text: string, index: number): number {
  for (let i = index; i < text.length; i++) {
    if (text[i] === "\n") return i;
    if (SENTENCE_END.test(text[i]) && (i + 1 === text.length || /\s/.test(text[i + 1]))) return i + 1;
  }
  return text.length;
}

function trimRange(text: string, start: number, end: number): [number, number] {
  while (start < end && /\s/.test(text[start])) start++;
  while (end > start && /\s/.test(text[end - 1])) end--;
  return [start, end];
}

/**
 * The sentence containing the mention [mentionStart, mentionEnd). If it is
 * longer than `maxLength`, a window around the mention cut at word boundaries.
 * The returned text is always an exact substring of `text`.
 */
export function extractExcerpt(
  text: string,
  mentionStart: number,
  mentionEnd: number,
  maxLength = MAX_EXCERPT_LENGTH,
): Excerpt {
  let [start, end] = trimRange(text, sentenceStart(text, mentionStart), sentenceEnd(text, mentionEnd));
  let truncatedStart = false;
  let truncatedEnd = false;

  if (end - start > maxLength) {
    const room = Math.max(0, maxLength - (mentionEnd - mentionStart));
    let windowStart = Math.max(start, mentionStart - Math.floor(room / 2));
    let windowEnd = Math.min(end, windowStart + maxLength);
    windowStart = Math.max(start, Math.min(windowStart, windowEnd - maxLength));
    // Snap inward to whole words.
    if (windowStart > start) {
      const space = text.indexOf(" ", windowStart);
      if (space !== -1 && space < mentionStart) windowStart = space + 1;
      truncatedStart = true;
    }
    if (windowEnd < end) {
      const space = text.lastIndexOf(" ", windowEnd);
      if (space >= mentionEnd) windowEnd = space;
      truncatedEnd = true;
    }
    [start, end] = trimRange(text, windowStart, windowEnd);
  }

  return {
    text: text.slice(start, end),
    start,
    end,
    mentionStart: mentionStart - start,
    mentionEnd: mentionEnd - start,
    truncatedStart,
    truncatedEnd,
  };
}
