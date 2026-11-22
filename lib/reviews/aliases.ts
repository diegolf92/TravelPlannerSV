// Hand-reviewed matching vocabulary for Local Perspectives.
//
// Persona narratives are written in Salvadoran Spanish and name places the
// way people say them ("El Tunco", "Ataco", "el lago de Coatepeque"), while
// KAI's records use catalog names ("El Tunco Beach", "Concepción de Ataco",
// "Lake Coatepeque"). Aliases bridge the two. Every alias points at a record
// that already exists in KAI's verified registry — nothing here creates a place.

/** Spanish names for curated places, by catalog id (lib/destination-catalog.ts). */
export const CURATED_ALIASES: Record<string, string[]> = {
  "el-tunco": ["El Tunco", "playa El Tunco"],
  "el-zonte": ["El Zonte", "playa El Zonte"],
  "santa-ana-volcano": ["volcán de Santa Ana", "volcán Santa Ana", "Ilamatepec", "Lamatepec"],
  "san-salvador-volcano": ["volcán de San Salvador", "volcán San Salvador", "El Boquerón", "Boquerón"],
  "el-imposible": ["El Imposible", "parque nacional El Imposible"],
  "joya-de-ceren": ["Joya de Cerén", "Cerén"],
  tazumal: ["Tazumal", "ruinas de Tazumal"],
  suchitoto: ["Suchitoto"],
  "concepcion-de-ataco": ["Concepción de Ataco", "Ataco"],
  "juayua-coffee-route": ["Juayúa"],
  // Bare "Coatepeque" is how people refer to the lake (the town is far less visited).
  "lake-coatepeque": ["lago de Coatepeque", "lago Coatepeque", "laguna de Coatepeque", "Coatepeque"],
  // Bare "Ilopango" is the city / airport, not the lake — only the lake forms match.
  "lake-ilopango": ["lago de Ilopango", "lago Ilopango"],
  "zona-rosa": ["Zona Rosa"],
  "paseo-el-carmen": ["Paseo El Carmen"],
  "la-gran-via": ["La Gran Vía"],
  "centro-historico-san-salvador": ["Centro Histórico de San Salvador"],
  "mercado-nacional-de-artesanias": ["Mercado Nacional de Artesanías"],
  olocuilta: ["Olocuilta"],
  "playa-el-sunzal": ["El Sunzal", "playa El Sunzal"],
  "termales-de-santa-teresa": ["Termales de Santa Teresa", "termales Santa Teresa"],
  "cascadas-de-tamanique": ["cascadas de Tamanique", "cascada de Tamanique", "chorros de Tamanique"],
  "puerta-del-diablo": ["Puerta del Diablo"],
};

/**
 * Extra Spanish forms for imported (OpenStreetMap / Wikidata) places, keyed by
 * the place's normalized name, since their ids are opaque.
 */
export const DISCOVERED_ALIASES: Record<string, string[]> = {
  "lago suchitlan": ["Suchitlán", "lago de Suchitlán"],
  "lago de guija": ["Güija"],
  chaparrastique: ["volcán de San Miguel", "volcán San Miguel", "volcán Chaparrastique"],
  "volcan de san vicente": ["Chichontepec"],
  "parque nacional montecristo": ["Montecristo"],
  "parque nacional los volcanes": ["parque de los volcanes"],
  "playa costa del sol": ["Costa del Sol"],
  "cerro el pital": ["El Pital"],
  "bahia de jiquilisco biosphere reserve": ["bahía de Jiquilisco"],
  "museo de la revolucion salvadorena": ["Museo de la Revolución"],
  "museo tin marin": ["Tin Marín"],
  "san andres": ["ruinas de San Andrés", "sitio arqueológico San Andrés", "sitio arqueológico de San Andrés"],
  "casa blanca": ["sitio arqueológico Casa Blanca", "ruinas de Casa Blanca"],
  "ciudad vieja": ["sitio arqueológico Ciudad Vieja", "ruinas de Ciudad Vieja"],
};

/**
 * Normalized names that must never match on their own: common Spanish words,
 * people's names, saints (fiestas patronales are everywhere in the
 * narratives), other countries/cities, and generic labels. Aliases above can
 * still reach the same places in an unambiguous form.
 */
export const EXCLUDED_TERMS = new Set<string>([
  // common words / given names
  "parada",
  "dolores",
  "victoria",
  "colon",
  "la muerta",
  "los encuentros",
  "el tigre",
  "taburete",
  "el caracol",
  "panoramico",
  "pena blanca",
  "pena pequena",
  "finca san luis",
  // countries and cities elsewhere
  "armenia",
  "berlin",
  "el congo",
  "santo domingo",
  "pyramid",
  // saints (fiestas patronales)
  "san jorge",
  "san isidro",
  "san sebastian",
  "san martin",
  "san marcelino",
  "san andres",
  // generic labels
  "casa blanca",
  "ciudad vieja",
  "petroglifos",
  "playa brava",
  "playa blanca",
  "playa dorada",
  "casa de la cultura",
  "area 1",
  "area 2",
  "area 3 y 4",
  "pena 1",
  "mirador 1",
  "mirador 3",
]);

/** Shortest normalized term allowed to match (avoids tiny, accidental matches). */
export const MIN_TERM_LENGTH = 4;

/**
 * Phrases that turn a mention negative ("nunca ha ido a…", "evita…"). A
 * sentence containing one is not used as a recommendation.
 */
export const NEGATIVE_CUES = [
  "nunca ha",
  "nunca han",
  "nunca fue",
  "no conoce",
  "no ha ido",
  "no ha visitado",
  "no ha podido",
  "no le gusta",
  "no le gustan",
  "no le atrae",
  "no soporta",
  "no volveria",
  "evita",
  "evitan",
  "detesta",
  "odia",
  "le aburre",
  "le aburren",
  "jamas",
  "prefiere no",
];
