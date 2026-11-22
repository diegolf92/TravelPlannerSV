// Run with: npm test
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test, { describe } from "node:test";
import { findPlace, getAllPlaces } from "@/lib/places/registry";
import { parsePerspectives, parsePlannerResponse } from "@/lib/planner/validate";
import { perspectiveExclusions, planStatus } from "./plan.ts";
import type { Destination } from "@/types/travel";
import { curatePerspectives, perspectivesFromRow, stableHash, type PersonaRow } from "./curate.ts";
import { PERSPECTIVE_COUNTS, PERSPECTIVES_META } from "./data/summary.ts";
import { extractExcerpt } from "./excerpt.ts";
import { detectPerspectivesIntent } from "./intent.ts";
import { buildMatchTerms, findMentions, isNegativeContext } from "./match.ts";
import { isCapitalArea, selectPerspective, type SelectionInput } from "./select.ts";
import { normalizeTerm, normalizeWithMap } from "./text.ts";
import { datasetRowUrl, type Perspective } from "./types.ts";

const places = getAllPlaces();
const terms = buildMatchTerms(places);
const namesIn = (text: string) => findMentions(text, terms).map((m) => findPlace(m.destinationId)?.name);

function place(id: string, overrides: Partial<Destination> = {}): Destination {
  return {
    id,
    name: id,
    location: "Somewhere",
    description: "",
    categories: [],
    tags: [],
    estimatedVisitDuration: "Half-day",
    estimatedVisitDays: 0.5,
    ...overrides,
  };
}

function row(text: string, overrides: Partial<PersonaRow> = {}): PersonaRow {
  return {
    rowIndex: 1,
    uuid: "row-1",
    travel_persona: text,
    age: 30,
    sex: "Femenino",
    occupation: "Actividades de agencias de viajes",
    municipality: "Ahuachapán Sur",
    department: "Ahuachapán",
    area: "urbano",
    ...overrides,
  };
}

describe("text normalization", () => {
  test("removes accents, lowercases and turns punctuation into spaces", () => {
    assert.equal(normalizeTerm("Juayúa"), "juayua");
    assert.equal(normalizeTerm("Apaneca-Ilamatepec"), "apaneca ilamatepec");
    assert.equal(normalizeTerm("  Güija, ¡sí!  "), "guija si");
  });

  test("keeps a map back to the original characters", () => {
    const original = "Café en Güija";
    const { text, map } = normalizeWithMap(original);
    assert.equal(text, "cafe en guija");
    const start = text.indexOf("guija");
    assert.equal(original.slice(map[start], map[start + 4] + 1), "Güija");
  });
});

describe("matching narratives to verified places", () => {
  test("matches names regardless of accents and case", () => {
    assert.deepEqual(namesIn("Le gusta caminar por SUCHITOTO los domingos."), ["Suchitoto"]);
    assert.deepEqual(namesIn("Visita Juayua y prueba el café."), ["Juayúa & the Coffee Route"]);
  });

  test("resolves aliases to the catalog record", () => {
    assert.deepEqual(namesIn("Sube a Ataco para pasear entre cafés."), ["Concepción de Ataco"]);
    assert.deepEqual(namesIn("Se escapa a la playa de El Tunco con sus amigos."), ["El Tunco Beach"]);
    assert.deepEqual(namesIn("Vamos a Ilamatepec al amanecer."), ["Santa Ana Volcano (Ilamatepec)"]);
    assert.deepEqual(namesIn("Pasa el día en el lago de Coatepeque."), ["Lake Coatepeque"]);
  });

  test("the longest phrase wins over a shorter one inside it", () => {
    assert.deepEqual(namesIn("Subió al volcán de Izalco con su hijo."), ["Volcán de Izalco"]);
    assert.deepEqual(namesIn("Subió al volcán Izalco con su hijo."), ["Volcán de Izalco"]);
  });

  test("does not match common words, saints, other countries or partial words", () => {
    assert.deepEqual(namesIn("Sueña con viajar a Berlín y a Armenia."), []);
    assert.deepEqual(namesIn("Celebra la fiesta de San Sebastián y la de San Martín."), []);
    assert.deepEqual(namesIn("Hizo una parada en el camino; sintió dolores de cabeza."), []);
    assert.deepEqual(namesIn("Los suchitotenses son amables."), []);
    // Bare "Ilopango" is the city/airport, not the lake.
    assert.deepEqual(namesIn("Trabaja cerca del aeropuerto de Ilopango."), []);
  });

  test("reports each place once, in order of appearance, with exact offsets", () => {
    const text = "Va a Suchitoto, luego a El Tunco y otra vez a Suchitoto.";
    const mentions = findMentions(text, terms);
    assert.deepEqual(
      mentions.map((m) => text.slice(m.start, m.end)),
      ["Suchitoto", "El Tunco"],
    );
  });

  test("every term points at a record in KAI's verified registry", () => {
    for (const term of terms) assert.ok(findPlace(term.destinationId), `${term.term} → ${term.destinationId}`);
  });

  test("ambiguous names (different places, same name) are dropped instead of guessed", () => {
    const a = place("a", { name: "Playa Gemela", department: "La Paz", provenance: "discovered" });
    const b = place("b", { name: "Playa Gemela", department: "Usulután", provenance: "discovered" });
    assert.equal(buildMatchTerms([a, b]).some((t) => t.term === "playa gemela"), false);
    // Same name and department = duplicate records of one place: kept, deterministically.
    const c = place("c", { name: "Playa Gemela", department: "La Paz", provenance: "discovered" });
    assert.equal(buildMatchTerms([c, a]).find((t) => t.term === "playa gemela")?.destinationId, "a");
  });

  test("detects negative framing", () => {
    assert.equal(isNegativeContext("Nunca ha ido a El Tunco porque le queda lejos."), true);
    assert.equal(isNegativeContext("Evita las multitudes de Suchitoto."), true);
    assert.equal(isNegativeContext("Los domingos visita Suchitoto con su familia."), false);
  });
});

describe("excerpts", () => {
  const text =
    "Oseas prefiere escapadas cortas. Los fines de semana le gusta subir a Ataco para pasear entre cafés. Nunca lleva agenda.";

  test("returns the whole sentence around the mention, verbatim", () => {
    const start = text.indexOf("Ataco");
    const excerpt = extractExcerpt(text, start, start + 5);
    assert.equal(excerpt.text, "Los fines de semana le gusta subir a Ataco para pasear entre cafés.");
    assert.equal(text.slice(excerpt.start, excerpt.end), excerpt.text);
    assert.equal(excerpt.text.slice(excerpt.mentionStart, excerpt.mentionEnd), "Ataco");
    assert.equal(excerpt.truncatedStart || excerpt.truncatedEnd, false);
  });

  test("cuts long sentences at word boundaries around the mention", () => {
    const long = `${"palabra ".repeat(60)}visita Suchitoto ${"otra ".repeat(60)}fin.`;
    const start = long.indexOf("Suchitoto");
    const excerpt = extractExcerpt(long, start, start + 9, 120);
    assert.ok(excerpt.text.length <= 120);
    assert.equal(long.slice(excerpt.start, excerpt.end), excerpt.text);
    assert.equal(excerpt.text.slice(excerpt.mentionStart, excerpt.mentionEnd), "Suchitoto");
    assert.equal(excerpt.truncatedStart && excerpt.truncatedEnd, true);
    assert.ok(!excerpt.text.startsWith(" ") && !excerpt.text.endsWith(" "));
  });
});

describe("building perspectives from dataset rows", () => {
  test("one perspective per positively mentioned place, with provenance", () => {
    const found = perspectivesFromRow(
      row("Le gusta subir a Ataco los domingos. Nunca ha ido a El Tunco."),
      terms,
    );
    assert.equal(found.length, 1);
    assert.equal(found[0].destinationId, "concepcion-de-ataco");
    assert.equal(found[0].id, "row-1:concepcion-de-ataco");
    assert.equal(found[0].rowIndex, 1);
    assert.equal(found[0].match.kind, "alias");
    assert.equal(found[0].excerpt, "Le gusta subir a Ataco los domingos.");
  });

  test("curation deduplicates, caps popular places and rows, and spreads departments", () => {
    const placesById = new Map(["p1", "p2", "p3"].map((id) => [id, place(id)]));
    const make = (n: number, destinationId: string, department: string): Perspective => ({
      id: `u${n}:${destinationId}`,
      rowIndex: n,
      uuid: `u${n}`,
      persona: { age: 30, sex: "Femenino", occupation: "x", municipality: "m", department, area: "rural" },
      destinationId,
      excerpt: `Texto ${n} sobre ${destinationId}.`,
      excerptStart: 0,
      excerptEnd: 10,
      mentionStart: 0,
      mentionEnd: 1,
      match: { kind: "name", term: destinationId },
    });
    const candidates = [
      ...Array.from({ length: 20 }, (_, i) => make(i, "p1", "San Salvador")),
      make(100, "p2", "Morazán"),
      make(101, "p3", "La Unión"),
      make(101, "p3", "La Unión"), // duplicate id
      make(102, "unknown", "Morazán"), // not a verified place
    ];
    const picked = curatePerspectives(candidates, placesById, { target: 10, maxPerDestination: 3, maxPerRow: 2 });
    assert.equal(picked.filter((p) => p.destinationId === "p1").length, 3);
    assert.ok(picked.some((p) => p.destinationId === "p2"));
    assert.ok(picked.some((p) => p.destinationId === "p3"));
    assert.equal(picked.some((p) => p.destinationId === "unknown"), false);
    assert.equal(new Set(picked.map((p) => p.id)).size, picked.length);
    // Deterministic.
    assert.deepEqual(curatePerspectives(candidates, placesById, { target: 10, maxPerDestination: 3, maxPerRow: 2 }), picked);
  });

  test("stableHash is deterministic", () => {
    assert.equal(stableHash("abc"), stableHash("abc"));
    assert.notEqual(stableHash("abc"), stableHash("abd"));
  });
});

describe("selection", () => {
  const coast = place("coast", { department: "La Libertad", latitude: 13.49, longitude: -89.38, tags: ["beaches"] });
  const capital = place("capital", { department: "San Salvador", latitude: 13.70, longitude: -89.19 });
  const east = place("east", { department: "Morazán", latitude: 13.93, longitude: -88.16, tags: ["history"] });
  const west = place("west", { department: "Ahuachapán", latitude: 13.87, longitude: -89.85 });
  const placesById = new Map([coast, capital, east, west].map((p) => [p.id, p]));
  const perspective = (id: string, destinationId: string): Perspective => ({
    id,
    rowIndex: 1,
    uuid: id,
    persona: { age: 40, sex: "Masculino", occupation: "x", municipality: "m", department: "Usulután", area: "rural" },
    destinationId,
    excerpt: "…",
    excerptStart: 0,
    excerptEnd: 1,
    mentionStart: 0,
    mentionEnd: 1,
    match: { kind: "name", term: destinationId },
  });
  const pool = [
    perspective("c1", "coast"),
    perspective("c2", "coast"),
    perspective("k1", "capital"),
    perspective("e1", "east"),
    perspective("w1", "west"),
    perspective("ghost", "not-in-registry"),
  ];
  const base: SelectionInput = {
    pool,
    findPlace: (id) => placesById.get(id),
    filter: { mode: "surprise" },
    dismissedIds: [],
    history: [],
    excludeDestinationIds: [],
    seed: 1,
  };

  test("never returns a place that isn't in the verified registry", () => {
    for (let seed = 0; seed < 50; seed++) {
      const pick = selectPerspective({ ...base, seed, history: ["c1", "c2", "k1", "e1", "w1"] });
      assert.notEqual(pick?.perspective.id, "ghost");
    }
  });

  test("walks through everything without repeating, varying places", () => {
    const history: string[] = [];
    for (let i = 0; i < 5; i++) {
      const pick = selectPerspective({ ...base, history, seed: i })!;
      assert.equal(pick.fallback, null);
      assert.equal(history.includes(pick.perspective.id), false);
      history.push(pick.perspective.id);
    }
    // The two perspectives about the same place are not shown back to back.
    const places = history.map((id) => pool.find((p) => p.id === id)!.destinationId);
    for (let i = 1; i < places.length; i++) assert.notEqual(places[i], places[i - 1]);
  });

  test("respects dismissals and already-planned places", () => {
    for (let seed = 0; seed < 30; seed++) {
      const pick = selectPerspective({ ...base, seed, dismissedIds: ["e1"], excludeDestinationIds: ["coast"] })!;
      assert.ok(!["e1", "c1", "c2"].includes(pick.perspective.id));
    }
  });

  test("filters by department", () => {
    const pick = selectPerspective({ ...base, filter: { mode: "region", department: "Morazán" } })!;
    assert.equal(pick.place.id, "east");
    assert.equal(pick.fallback, null);
  });

  test("beyond the capital leaves out the metropolitan area", () => {
    assert.equal(isCapitalArea(capital), true);
    assert.equal(isCapitalArea(east), false);
    for (let seed = 0; seed < 30; seed++) {
      const pick = selectPerspective({ ...base, seed, filter: { mode: "beyond-capital" } })!;
      assert.notEqual(pick.place.id, "capital");
    }
  });

  test("recycles the oldest seen perspective when a filter is exhausted", () => {
    const pick = selectPerspective({ ...base, filter: { mode: "region", department: "La Libertad" }, history: ["c2", "c1"] })!;
    assert.equal(pick.fallback, "recycled");
    assert.equal(pick.perspective.id, "c2");
  });

  test("relaxes the filter, and says so, when a region has nothing", () => {
    const pick = selectPerspective({ ...base, filter: { mode: "region", department: "Cabañas" } })!;
    assert.equal(pick.fallback, "relaxed");
    assert.ok(pick.place);
  });

  test("returns null when nothing is left", () => {
    assert.equal(selectPerspective({ ...base, dismissedIds: pool.map((p) => p.id) }), null);
  });

  test("is deterministic for a seed", () => {
    assert.equal(selectPerspective(base)?.perspective.id, selectPerspective(base)?.perspective.id);
  });
});

describe("chat intent (fallback mode)", () => {
  test("recognizes undecided travelers in English and Spanish", () => {
    assert.deepEqual(detectPerspectivesIntent("I don't know where to go"), { mode: "surprise" });
    assert.deepEqual(detectPerspectivesIntent("Surprise me!"), { mode: "surprise" });
    assert.deepEqual(detectPerspectivesIntent("Sorpréndeme"), { mode: "surprise" });
    assert.deepEqual(detectPerspectivesIntent("Where would someone from El Salvador recommend?"), { mode: "surprise" });
  });

  test("recognizes less-touristy and outside-the-capital requests", () => {
    assert.deepEqual(detectPerspectivesIntent("Show me something less touristy"), { mode: "beyond-capital" });
    assert.deepEqual(detectPerspectivesIntent("I want to discover places outside San Salvador"), { mode: "beyond-capital" });
    assert.deepEqual(detectPerspectivesIntent("algo fuera de la capital"), { mode: "beyond-capital" });
  });

  test("picks up a department when one is named", () => {
    assert.deepEqual(detectPerspectivesIntent("Surprise me in Morazán"), { mode: "region", department: "Morazán" });
  });

  test("ignores ordinary planning messages", () => {
    assert.equal(detectPerspectivesIntent("5 days from Miami, surf and volcanoes"), null);
    assert.equal(detectPerspectivesIntent("Add El Tunco to my trip"), null);
  });
});

describe("itinerary integration", () => {
  test("knows whether a place is planned, approved or new", () => {
    assert.equal(planStatus("a", ["a"], ["a"]), "planned");
    assert.equal(planStatus("a", ["a"], []), "approved");
    assert.equal(planStatus("a", [], []), "none");
  });

  test("new perspectives skip places already approved, planned or passed on", () => {
    assert.deepEqual(
      perspectiveExclusions({ approvedIds: ["a", "b"], plannedIds: ["b", "c"], rejectedIds: ["d"] }).sort(),
      ["a", "b", "c", "d"],
    );
  });
});

describe("AI planner hand-off", () => {
  test("accepts known modes and real departments only", () => {
    assert.deepEqual(parsePerspectives({ mode: "surprise" }), { mode: "surprise" });
    assert.deepEqual(parsePerspectives({ mode: "beyond-capital", department: "Morazán" }), { mode: "beyond-capital" });
    assert.deepEqual(parsePerspectives({ mode: "region", department: "Morazán" }), { mode: "region", department: "Morazán" });
    // An invented department falls back to a general surprise instead of a broken filter.
    assert.deepEqual(parsePerspectives({ mode: "region", department: "Atlantis" }), { mode: "surprise" });
    assert.equal(parsePerspectives({ mode: "reviews" }), null);
    assert.equal(parsePerspectives(null), null);
  });

  test("is read from the model's JSON", () => {
    const parsed = parsePlannerResponse(
      JSON.stringify({ reply: "Take a look at Local Perspectives.", perspectives: { mode: "beyond-capital" } }),
    );
    assert.ok(parsed.ok);
    assert.deepEqual(parsed.ok && parsed.response.perspectives, { mode: "beyond-capital" });
    const without = parsePlannerResponse(JSON.stringify({ reply: "Hi" }));
    assert.equal(without.ok && without.response.perspectives, null);
  });
});

describe("generated dataset sample (lib/reviews/data)", () => {
  const perspectives = JSON.parse(
    readFileSync(new URL("./data/perspectives.json", import.meta.url), "utf8"),
  ) as Perspective[];

  test("comes from the real Hugging Face dataset, with provenance", () => {
    assert.equal(PERSPECTIVES_META.dataset, "nvidia/Nemotron-Personas-El-Salvador");
    assert.equal(PERSPECTIVES_META.license, "CC BY 4.0");
    assert.ok(PERSPECTIVES_META.rowsFetched >= 1000);
    assert.equal(PERSPECTIVES_META.perspectives, perspectives.length);
    assert.ok(perspectives.length >= 100);
    assert.match(datasetRowUrl(5), /huggingface\.co\/datasets\/nvidia\/Nemotron-Personas-El-Salvador\/viewer\/default\/train\?row=5$/);
  });

  test("every perspective is about a verified place and quotes a real mention", () => {
    for (const p of perspectives) {
      assert.ok(findPlace(p.destinationId), `unverified place ${p.destinationId}`);
      const mention = normalizeTerm(p.excerpt.slice(p.mentionStart, p.mentionEnd));
      assert.equal(mention, p.match.term, `${p.id}: "${mention}" vs "${p.match.term}"`);
      assert.equal(p.excerptEnd - p.excerptStart, p.excerpt.length);
      assert.ok(Number.isInteger(p.rowIndex) && p.rowIndex >= 0);
      assert.equal(isNegativeContext(p.excerpt), false);
    }
  });

  test("has no duplicates, caps popular places and spans the country", () => {
    assert.equal(new Set(perspectives.map((p) => p.id)).size, perspectives.length);
    const perPlace = new Map<string, number>();
    perspectives.forEach((p) => perPlace.set(p.destinationId, (perPlace.get(p.destinationId) ?? 0) + 1));
    assert.ok(Math.max(...perPlace.values()) <= 8);
    assert.equal(new Set(perspectives.map((p) => p.persona.department)).size, 14);
    assert.deepEqual(
      Object.fromEntries([...perPlace].sort(([a], [b]) => a.localeCompare(b))),
      PERSPECTIVE_COUNTS,
    );
  });
});
