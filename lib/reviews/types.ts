// Local Perspectives — domain types.
//
// A "perspective" is one exact excerpt from a synthetic persona's
// `travel_persona` narrative in NVIDIA's Nemotron-Personas-El-Salvador
// dataset that mentions a place KAI has verified. The persona is synthetic
// (AI-generated); the excerpt is quoted verbatim and is never rewritten.
// The place is always a record from KAI's own verified registry.

export const DATASET_ID = "nvidia/Nemotron-Personas-El-Salvador";
export const DATASET_URL = `https://huggingface.co/datasets/${DATASET_ID}`;
export const DATASET_LICENSE = "CC BY 4.0";
export const DATASET_LICENSE_URL = "https://creativecommons.org/licenses/by/4.0/";

/** Link to one row in the Hugging Face dataset viewer. */
export function datasetRowUrl(rowIndex: number): string {
  return `${DATASET_URL}/viewer/default/train?row=${rowIndex}`;
}

/** How a narrative mention was tied to a KAI place. */
export type MatchKind =
  /** The place's own name (normalized). */
  | "name"
  /** A hand-reviewed alias (e.g. "Ataco" → Concepción de Ataco). */
  | "alias"
  /** A mechanical variant of the name (e.g. "volcán Izalco" ↔ "Volcán de Izalco"). */
  | "variant";

/** Persona attributes shown next to an excerpt (a deliberately small subset of the row). */
export type PersonaContext = {
  age: number;
  /** As published in the dataset ("Femenino" / "Masculino"). */
  sex: string;
  /** CIIU Rev.4 economic-activity class, as published. */
  occupation: string;
  /** One of the 44 municipalities of the 2024 organization, e.g. "Ahuachapán Sur". */
  municipality: string;
  /** One of the 14 departments. */
  department: string;
  /** "urbano" | "rural". */
  area: string;
};

export type Perspective = {
  /** Stable id: `${uuid}:${destinationId}`. */
  id: string;
  /** Dataset row index (train split) — links to the exact row on Hugging Face. */
  rowIndex: number;
  /** The row's `uuid` field. */
  uuid: string;
  persona: PersonaContext;
  /** A place from KAI's verified registry (lib/places/registry.ts). */
  destinationId: string;
  /** Exact substring of the row's `travel_persona` — never edited. */
  excerpt: string;
  /** Where the excerpt sits in `travel_persona` (character offsets, end exclusive). */
  excerptStart: number;
  excerptEnd: number;
  /** The mention inside `excerpt` (offsets relative to the excerpt). */
  mentionStart: number;
  mentionEnd: number;
  /** The sentence was cut to fit; the UI shows "…" on that side. */
  truncatedStart?: boolean;
  truncatedEnd?: boolean;
  match: { kind: MatchKind; term: string };
};

/** Provenance for the generated perspectives file. */
export type PerspectivesMeta = {
  dataset: string;
  datasetUrl: string;
  license: string;
  /** Dataset git revision (sha) on Hugging Face when the sample was fetched. */
  revision: string | null;
  /** ISO date of the import. */
  importedAt: string;
  sourceField: "travel_persona";
  totalRows: number;
  rowsFetched: number;
  rowsWithMentions: number;
  mentionsFound: number;
  /** Mentions dropped because the sentence was negative ("nunca ha ido…", "evita…"). */
  negativeMentionsSkipped: number;
  perspectives: number;
  destinations: number;
  personaDepartments: number;
  destinationDepartments: number;
  /** How rows were chosen: evenly spaced pages over the whole split. */
  sampling: string;
};

export type PerspectivesData = {
  meta: PerspectivesMeta;
  perspectives: Perspective[];
};
