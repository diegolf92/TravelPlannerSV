// Local Perspectives import: samples real rows from NVIDIA's
// Nemotron-Personas-El-Salvador dataset (Hugging Face, CC BY 4.0), finds the
// places each synthetic persona's `travel_persona` narrative mentions, keeps
// only mentions of places in KAI's verified registry, cuts the exact sentence
// around each mention, and writes a balanced set to lib/reviews/data/.
//
// Run: npm run import:personas
// Options (env): PERSONAS_PAGES (default 100 pages × 100 rows), PERSONAS_TARGET (default 480).
//
// Rows come from the Hugging Face datasets-server `/rows` API, in evenly
// spaced pages over the whole train split (deterministic, ~6k rows, a few MB)
// instead of the full 542 MB Parquet download. If the API is unreachable the
// existing generated data is left untouched.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getAllPlaces } from "../lib/places/registry.ts";
import { DEFAULT_CURATE_OPTIONS, curatePerspectives, perspectivesFromRow, type ExtractStats, type PersonaRow } from "../lib/reviews/curate.ts";
import { buildMatchTerms } from "../lib/reviews/match.ts";
import { DATASET_ID, DATASET_LICENSE, DATASET_URL, type Perspective, type PerspectivesMeta } from "../lib/reviews/types.ts";

const API = "https://datasets-server.huggingface.co";
const HUB_API = `https://huggingface.co/api/datasets/${DATASET_ID}`;
const CONFIG = "default";
const SPLIT = "train";
const PAGE_SIZE = 100; // datasets-server maximum
const PAGES = Number(process.env.PERSONAS_PAGES) > 0 ? Number(process.env.PERSONAS_PAGES) : 100;
const TARGET = Number(process.env.PERSONAS_TARGET) > 0 ? Number(process.env.PERSONAS_TARGET) : DEFAULT_CURATE_OPTIONS.target;
const CONCURRENCY = 2;
const TIMEOUT_MS = 30_000;
const MAX_ATTEMPTS = 5;
/** Abort (keeping the old data) if fewer than this share of pages could be fetched. */
const MIN_PAGE_SUCCESS = 0.5;
const REQUIRED_FIELDS = ["uuid", "travel_persona", "age", "sex", "occupation", "municipality", "department", "area"] as const;
const FALLBACK_TOTAL_ROWS = 148_000;

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "lib", "reviews", "data");
// Raw pages are cached locally (node_modules/.cache is git-ignored) so re-runs and
// re-curation don't hit the API again. PERSONAS_REFRESH=1 ignores the cache.
const cacheDir = path.join(root, "node_modules", ".cache", "kai-personas");
const useCache = process.env.PERSONAS_REFRESH !== "1";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const userAgent = "KAI-travel-planner-importer/1.0 (+https://github.com/CUBO-IA/kai-travel-planner)";

/** GET JSON with a timeout and retries (exponential backoff; honours Retry-After on 429/503). */
async function getJson<T>(url: string, label: string): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(url, { headers: { "User-Agent": userAgent }, signal: controller.signal });
      if (res.ok) return (await res.json()) as T;
      const body = await res.text().catch(() => "");
      const detail = /^\s*</.test(body) ? "(HTML error page)" : body.slice(0, 160);
      lastError = new Error(`HTTP ${res.status} ${detail}`);
      // 4xx other than 429 won't succeed on retry.
      if (res.status >= 400 && res.status < 500 && res.status !== 429) break;
      const retryAfter = Number(res.headers.get("retry-after"));
      if (retryAfter > 0) await sleep(Math.min(retryAfter, 60) * 1000);
    } catch (error) {
      lastError = error;
    } finally {
      clearTimeout(timer);
    }
    if (attempt < MAX_ATTEMPTS) {
      const wait = 2000 * 2 ** (attempt - 1);
      console.log(`  ${label}: attempt ${attempt} failed (${String(lastError instanceof Error ? lastError.message : lastError)}); retrying in ${wait / 1000}s`);
      await sleep(wait);
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

type RowsResponse = {
  num_rows_total?: number;
  rows: { row_idx: number; row: Record<string, unknown>; truncated_cells?: string[] }[];
};
type ConfigInfo = { features?: Record<string, unknown>; splits?: { train?: { num_examples?: number } } };
/** With `config=` the info is returned directly; without it, keyed by config name. */
type InfoResponse = { dataset_info?: ConfigInfo & { default?: ConfigInfo } };

// ── 1. Schema and size ─────────────────────────────────────────────────────
console.log(`Dataset: ${DATASET_URL}`);
let totalRows = FALLBACK_TOTAL_ROWS;
try {
  const info = await getJson<InfoResponse>(`${API}/info?dataset=${encodeURIComponent(DATASET_ID)}&config=${CONFIG}`, "info");
  const config: ConfigInfo = info.dataset_info?.features ? info.dataset_info : (info.dataset_info?.default ?? {});
  const features = config.features ?? {};
  const missing = REQUIRED_FIELDS.filter((f) => !(f in features));
  if (missing.length > 0) {
    console.error(`The dataset schema changed — missing fields: ${missing.join(", ")}. Update the importer.`);
    process.exit(1);
  }
  totalRows = config.splits?.train?.num_examples ?? totalRows;
  console.log(`Schema OK (${Object.keys(features).length} fields), ${totalRows} rows in ${SPLIT}`);
} catch (error) {
  console.log(`Schema check unavailable (${error instanceof Error ? error.message : error}); fields are validated per row instead.`);
}

let revision: string | null = null;
try {
  revision = (await getJson<{ sha?: string }>(HUB_API, "revision")).sha ?? null;
  console.log(`Revision: ${revision}`);
} catch {
  console.log("Revision unavailable; continuing without it.");
}

// ── 2. Sample rows: evenly spaced pages over the whole split ───────────────
const offsets = Array.from({ length: PAGES }, (_, i) =>
  PAGES === 1 ? 0 : Math.floor((i * (totalRows - PAGE_SIZE)) / (PAGES - 1)),
);
const rows: PersonaRow[] = [];
let pagesOk = 0;
let pagesCached = 0;
let rowsInvalid = 0;
let rowsTruncated = 0;

function toRow(entry: RowsResponse["rows"][number]): PersonaRow | null {
  const r = entry.row;
  if (entry.truncated_cells?.includes("travel_persona")) {
    rowsTruncated++;
    return null;
  }
  const text = (key: string) => (typeof r[key] === "string" ? (r[key] as string) : "");
  const row: PersonaRow = {
    rowIndex: entry.row_idx,
    uuid: text("uuid"),
    travel_persona: text("travel_persona"),
    age: typeof r.age === "number" ? r.age : Number(r.age),
    sex: text("sex"),
    occupation: text("occupation"),
    municipality: text("municipality"),
    department: text("department"),
    area: text("area"),
  };
  if (!row.uuid || !row.travel_persona || !row.department || !Number.isFinite(row.age)) {
    rowsInvalid++;
    return null;
  }
  return row;
}

async function fetchPage(offset: number): Promise<void> {
  const cacheFile = path.join(cacheDir, `rows-${offset}-${PAGE_SIZE}.json`);
  if (useCache && existsSync(cacheFile)) {
    const cached = JSON.parse(readFileSync(cacheFile, "utf8")) as RowsResponse;
    for (const entry of cached.rows ?? []) {
      const row = toRow(entry);
      if (row) rows.push(row);
    }
    pagesOk++;
    pagesCached++;
    return;
  }
  const url = `${API}/rows?dataset=${encodeURIComponent(DATASET_ID)}&config=${CONFIG}&split=${SPLIT}&offset=${offset}&length=${PAGE_SIZE}`;
  try {
    const page = await getJson<RowsResponse>(url, `rows@${offset}`);
    mkdirSync(cacheDir, { recursive: true });
    writeFileSync(cacheFile, JSON.stringify(page));
    for (const entry of page.rows ?? []) {
      const row = toRow(entry);
      if (row) rows.push(row);
    }
    pagesOk++;
  } catch (error) {
    console.log(`  rows@${offset}: SKIPPED (${error instanceof Error ? error.message : error})`);
  }
}

console.log(`Fetching ${PAGES} pages × ${PAGE_SIZE} rows…`);
for (let i = 0; i < offsets.length; i += CONCURRENCY) {
  await Promise.all(offsets.slice(i, i + CONCURRENCY).map(fetchPage));
  process.stdout.write(`  ${Math.min(i + CONCURRENCY, offsets.length)}/${offsets.length} pages\r`);
  await sleep(800); // be gentle with the public API
}
console.log("");

if (pagesOk / PAGES < MIN_PAGE_SUCCESS) {
  console.error(`Only ${pagesOk}/${PAGES} pages could be fetched — keeping the existing data. Re-run later.`);
  process.exit(1);
}
rows.sort((a, b) => a.rowIndex - b.rowIndex);
console.log(`Rows: ${rows.length} usable (${pagesOk}/${PAGES} pages, ${pagesCached} from cache; ${rowsInvalid} invalid, ${rowsTruncated} truncated skipped)`);

// ── 3. Match against KAI's verified places ─────────────────────────────────
const places = getAllPlaces();
const placesById = new Map(places.map((p) => [p.id, p]));
const terms = buildMatchTerms(places);
console.log(`Matching against ${places.length} verified places (${terms.length} terms)`);

const stats: ExtractStats = { mentions: 0, negativeSkipped: 0 };
const candidates: Perspective[] = [];
let rowsWithMentions = 0;
for (const row of rows) {
  const found = perspectivesFromRow(row, terms, stats);
  if (found.length > 0) rowsWithMentions++;
  candidates.push(...found);
}
console.log(
  `Mentions: ${stats.mentions} in ${rowsWithMentions} rows; ${stats.negativeSkipped} negative skipped; ${candidates.length} candidates`,
);

// ── 4. Balance and write ───────────────────────────────────────────────────
const perspectives = curatePerspectives(candidates, placesById, { ...DEFAULT_CURATE_OPTIONS, target: TARGET });
const destinationIds = new Set(perspectives.map((p) => p.destinationId));
const personaDepartments = new Set(perspectives.map((p) => p.persona.department));
const destinationDepartments = new Set([...destinationIds].map((id) => placesById.get(id)?.department).filter(Boolean));

const meta: PerspectivesMeta = {
  dataset: DATASET_ID,
  datasetUrl: DATASET_URL,
  license: DATASET_LICENSE,
  revision,
  importedAt: new Date().toISOString().slice(0, 10),
  sourceField: "travel_persona",
  totalRows,
  rowsFetched: rows.length,
  rowsWithMentions,
  mentionsFound: stats.mentions,
  negativeMentionsSkipped: stats.negativeSkipped,
  perspectives: perspectives.length,
  destinations: destinationIds.size,
  personaDepartments: personaDepartments.size,
  destinationDepartments: destinationDepartments.size,
  sampling: `${pagesOk} of ${PAGES} evenly spaced pages of ${PAGE_SIZE} rows over the ${SPLIT} split (datasets-server /rows)`,
};

const counts: Record<string, number> = {};
for (const p of perspectives) counts[p.destinationId] = (counts[p.destinationId] ?? 0) + 1;
const sortedCounts = Object.fromEntries(Object.entries(counts).sort(([a], [b]) => a.localeCompare(b)));

mkdirSync(outDir, { recursive: true });
// One record per line keeps diffs reviewable.
writeFileSync(
  path.join(outDir, "perspectives.json"),
  `[\n${perspectives.map((p) => JSON.stringify(p)).join(",\n")}\n]\n`,
);
writeFileSync(
  path.join(outDir, "summary.ts"),
  `// GENERATED by scripts/import-personas.ts — do not edit by hand. Re-generate with: npm run import:personas
// Source: ${DATASET_URL} (NVIDIA & WideLabs, ${DATASET_LICENSE}).
// The excerpts in perspectives.json are quoted verbatim from synthetic personas' \`travel_persona\`
// narratives and matched by KAI to its verified places (an adaptation of the dataset).
import type { PerspectivesMeta } from "../types";

export const PERSPECTIVES_META: PerspectivesMeta = ${JSON.stringify(meta, null, 2)};

/** Perspectives available per verified place id. */
export const PERSPECTIVE_COUNTS: Record<string, number> = ${JSON.stringify(sortedCounts, null, 2)};
`,
);

console.log(
  `Wrote ${perspectives.length} perspectives about ${destinationIds.size} places; personas from ${personaDepartments.size} departments, places in ${destinationDepartments.size} departments.`,
);
const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 10);
console.log(`Most represented: ${top.map(([id, n]) => `${placesById.get(id)?.name} ${n}`).join(", ")}`);
