// Recognizes "I don't know where to go" style requests, for when the AI
// planner is unavailable (the AI planner decides this itself otherwise —
// see `perspectives` in lib/planner/types.ts).
import { DEPARTMENTS } from "@/lib/discovery/geo";
import type { PerspectiveFilter } from "./select";
import { normalizeTerm } from "./text";

const SURPRISE = [
  "surprise me",
  "dont know where",
  "don t know where",
  "do not know where",
  "no idea where",
  "not sure where",
  "inspire me",
  "random place",
  "anywhere is fine",
  "sorprendeme",
  "sorprendenos",
  "no se a donde",
  "no se adonde",
  "no se donde ir",
  "no tengo plan",
  "no tengo idea",
  "inspirame",
  "algo al azar",
  // local-recommendation phrasing
  "would a local",
  "locals recommend",
  "local recommend",
  "what do locals",
  "someone from el salvador",
  "a salvadoran recommend",
  "salvadorans recommend",
  "recomendaria un salvadoreno",
  "recomiendan los salvadorenos",
  "que recomienda la gente",
];

const BEYOND_CAPITAL = [
  "outside san salvador",
  "outside of san salvador",
  "outside the capital",
  "beyond the capital",
  "away from the capital",
  "away from san salvador",
  "less touristy",
  "not touristy",
  "off the beaten",
  "hidden gem",
  "fuera de san salvador",
  "fuera de la capital",
  "lejos de la capital",
  "menos turistic",
  "poco turistic",
  "poco conocid",
  "lugares escondidos",
];

const DEPARTMENT_TERMS = DEPARTMENTS.map((department) => ({ department, term: normalizeTerm(department) }));

/** The Local Perspectives view a message asks for, or null when it doesn't. */
export function detectPerspectivesIntent(message: string): PerspectiveFilter | null {
  const text = ` ${normalizeTerm(message)} `;
  const has = (phrases: string[]) => phrases.some((p) => text.includes(` ${p}`));
  const beyond = has(BEYOND_CAPITAL);
  const surprise = has(SURPRISE);
  if (!beyond && !surprise) return null;

  // "surprise me in Morazán" → that department (but "outside San Salvador" is not a region request).
  if (!beyond) {
    const named = DEPARTMENT_TERMS.find(({ term }) => text.includes(` ${term} `));
    if (named) return { mode: "region", department: named.department };
  }
  return { mode: beyond ? "beyond-capital" : "surprise" };
}
