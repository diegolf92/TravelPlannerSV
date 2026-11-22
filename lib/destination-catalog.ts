import type { Destination } from "@/types/travel";

// Structured destination catalog for the discovery engine (distinct from the
// UI-only mock data in lib/destinations.ts used by the homepage inspiration grid).
//
// Costs and durations are approximate planning estimates for a typical
// independent traveler (entrance fees, a local guide where customary, food,
// and local transport) — they exclude lodging and international flights, and
// are illustrative rather than guaranteed prices.
//
// Coordinates are landmark/town-level approximations (a few hundred meters of
// precision) suitable for placing a point on a map — not precise GPS pins.
// They're used only for straight-line "nearby" filtering, never for routing,
// driving distances or travel times.
//
// `area` is the broad region a place is in; `vibe` is its general character
// (quiet / moderate / lively) as a planning hint for requests like "somewhere
// quieter" — neither is a verified or time-specific measurement.
//
// This catalog is the single source of truth for what Kai can recommend: the
// AI planner (lib/planner) may only select ids that exist here.
export const destinationCatalog: Destination[] = [
  {
    id: "el-tunco",
    name: "El Tunco Beach",
    location: "La Libertad",
    description:
      "A laid-back Pacific surf village with volcanic black-sand shores, beachfront hostels, and golden sunsets.",
    categories: ["beach", "surf", "nightlife"],
    area: "coast",
    vibe: "lively",
    tags: ["surfing", "beaches", "nightlife", "relaxation"],
    estimatedVisitDuration: "2–3 days",
    estimatedVisitDays: 3,
    estimatedCost: { minAmount: 25, maxAmount: 60, currency: "USD" },
    latitude: 13.4913,
    longitude: -89.3879,
    practicalConsiderations: [
      "Surf conditions are best roughly April–October; board rentals and lessons are widely available.",
      "Rocky entry points — reef shoes help for swimmers.",
    ],
  },
  {
    id: "el-zonte",
    name: "El Zonte (Bitcoin Beach)",
    location: "La Libertad",
    description:
      "A charming surf beach known worldwide as 'Bitcoin Beach', with a relaxed café and co-working scene.",
    categories: ["beach", "surf"],
    area: "coast",
    vibe: "quiet",
    tags: ["surfing", "beaches", "relaxation"],
    estimatedVisitDuration: "2–3 days",
    estimatedVisitDays: 3,
    estimatedCost: { minAmount: 25, maxAmount: 55, currency: "USD" },
    latitude: 13.4974,
    longitude: -89.3611,
    practicalConsiderations: [
      "Smaller and quieter than El Tunco — a short taxi ride away for nightlife.",
      "Many vendors accept Bitcoin as a novelty, but USD cash is still the practical default.",
    ],
  },
  {
    id: "santa-ana-volcano",
    name: "Santa Ana Volcano (Ilamatepec)",
    location: "Santa Ana",
    description:
      "El Salvador's tallest volcano, with a sulfuric turquoise crater lake and sweeping views at the summit.",
    categories: ["volcano", "nature", "adventure"],
    area: "west",
    vibe: "moderate",
    tags: ["volcanoes", "hiking", "nature", "adventure"],
    estimatedVisitDuration: "Half-day",
    estimatedVisitDays: 0.5,
    estimatedCost: { minAmount: 8, maxAmount: 20, currency: "USD" },
    latitude: 13.8536,
    longitude: -89.63,
    practicalConsiderations: [
      "Hikes typically run with a group and park ranger for safety — check current access rules before planning.",
      "Bring water, sun protection, and sturdy shoes; trail conditions vary with recent weather.",
    ],
  },
  {
    id: "san-salvador-volcano",
    name: "San Salvador Volcano (El Boquerón)",
    location: "San Salvador",
    description:
      "An easy crater-rim walk just outside the capital, with a dramatic 1.5 km-wide volcanic caldera.",
    categories: ["volcano", "nature"],
    area: "san-salvador",
    vibe: "moderate",
    tags: ["volcanoes", "nature", "hiking"],
    estimatedVisitDuration: "Half-day",
    estimatedVisitDays: 0.5,
    estimatedCost: { minAmount: 5, maxAmount: 15, currency: "USD" },
    latitude: 13.7342,
    longitude: -89.2904,
    practicalConsiderations: [
      "One of the most accessible volcano visits near the capital — good for a short trip.",
      "Can be cool and misty at the summit; a light jacket helps.",
    ],
  },
  {
    id: "el-imposible",
    name: "El Imposible National Park",
    location: "Ahuachapán",
    description:
      "El Salvador's largest protected forest, with waterfalls, canyon trails, and rich birdlife for serious hikers.",
    categories: ["nature", "adventure"],
    area: "west",
    vibe: "quiet",
    tags: ["nature", "hiking", "adventure", "waterfalls"],
    estimatedVisitDuration: "1–2 days",
    estimatedVisitDays: 2,
    estimatedCost: { minAmount: 15, maxAmount: 40, currency: "USD" },
    latitude: 13.84,
    longitude: -89.95,
    practicalConsiderations: [
      "A certified local guide is generally required to enter the trail system.",
      "Trails can be demanding — more suited to travelers comfortable with multi-hour hikes.",
    ],
  },
  {
    id: "joya-de-ceren",
    name: "Joya de Cerén",
    location: "La Libertad",
    description:
      "The 'Pompeii of the Americas' — a remarkably preserved Maya farming village buried in volcanic ash, and a UNESCO World Heritage Site.",
    categories: ["history", "culture"],
    area: "west",
    vibe: "quiet",
    tags: ["history", "culture", "museums"],
    estimatedVisitDuration: "Half-day",
    estimatedVisitDays: 0.5,
    estimatedCost: { minAmount: 5, maxAmount: 15, currency: "USD" },
    latitude: 13.8228,
    longitude: -89.3592,
    practicalConsiderations: [
      "Small on-site museum; most visits run 1–2 hours plus travel time.",
      "Best combined with another stop in La Libertad given the short visit length.",
    ],
  },
  {
    id: "tazumal",
    name: "Tazumal Archaeological Site",
    location: "Chalchuapa, Santa Ana",
    description:
      "One of El Salvador's most significant pre-Columbian ruins, with a step pyramid and artifacts spanning centuries of Maya occupation.",
    categories: ["history", "culture"],
    area: "west",
    vibe: "quiet",
    tags: ["history", "culture", "museums"],
    estimatedVisitDuration: "Half-day",
    estimatedVisitDays: 0.5,
    estimatedCost: { minAmount: 3, maxAmount: 10, currency: "USD" },
    latitude: 13.9808,
    longitude: -89.673,
    practicalConsiderations: [
      "Pairs naturally with Santa Ana Volcano or Lake Coatepeque given the shared region.",
    ],
  },
  {
    id: "suchitoto",
    name: "Suchitoto",
    location: "Cuscatlán",
    description:
      "Cobblestone streets, whitewashed colonial architecture, and lakeside views over Embalse Cerrón Grande.",
    categories: ["culture", "history"],
    area: "north",
    vibe: "quiet",
    tags: ["culture", "history", "colonial-town", "relaxation", "shopping"],
    estimatedVisitDuration: "1–2 days",
    estimatedVisitDays: 2,
    estimatedCost: { minAmount: 25, maxAmount: 55, currency: "USD" },
    latitude: 13.9383,
    longitude: -89.0272,
    practicalConsiderations: [
      "Known for a relaxed arts and crafts scene — a good slower-paced stop.",
      "Boat trips on the lake are a common add-on and priced separately.",
    ],
  },
  {
    id: "concepcion-de-ataco",
    name: "Concepción de Ataco",
    location: "Ahuachapán (Ruta de las Flores)",
    description:
      "A colorful colonial mountain town on the Ruta de las Flores, known for murals, weekend food stalls, and nearby coffee farms.",
    categories: ["culture", "coffee"],
    area: "west",
    vibe: "moderate",
    tags: ["culture", "colonial-town", "coffee", "food", "shopping"],
    estimatedVisitDuration: "1–2 days",
    estimatedVisitDays: 2,
    estimatedCost: { minAmount: 20, maxAmount: 50, currency: "USD" },
    latitude: 13.8724,
    longitude: -89.8438,
    practicalConsiderations: [
      "Weekend food fairs (ferias) are a highlight but much quieter on weekdays.",
      "Cool mountain evenings — pack a light layer.",
    ],
  },
  {
    id: "juayua-coffee-route",
    name: "Juayúa & the Coffee Route",
    location: "Sonsonate (Ruta de las Flores)",
    description:
      "A coffee-growing highland town with farm tours, waterfall hikes, and a well-known weekend food festival.",
    categories: ["coffee", "food", "nature"],
    area: "west",
    vibe: "moderate",
    tags: ["coffee", "food", "hiking", "nature", "waterfalls"],
    estimatedVisitDuration: "1–2 days",
    estimatedVisitDays: 2,
    estimatedCost: { minAmount: 20, maxAmount: 50, currency: "USD" },
    latitude: 13.8526,
    longitude: -89.7508,
    practicalConsiderations: [
      "Coffee farm tours are usually booked locally a day ahead rather than online.",
      "Nearby waterfall trails (e.g. Los Chorros de la Calera) involve uneven terrain.",
    ],
  },
  {
    id: "lake-coatepeque",
    name: "Lake Coatepeque",
    location: "Santa Ana",
    description:
      "A striking volcanic crater lake with turquoise water, lakeside restaurants, and swimming docks.",
    categories: ["lake", "nature"],
    area: "west",
    vibe: "quiet",
    tags: ["lakes", "nature", "relaxation", "family"],
    estimatedVisitDuration: "Full day",
    estimatedVisitDays: 1,
    estimatedCost: { minAmount: 20, maxAmount: 50, currency: "USD" },
    latitude: 13.8717,
    longitude: -89.5486,
    practicalConsiderations: [
      "Lakeside restaurants typically charge for dock/day-pass access.",
      "A relaxed, scenic stop — pairs well with a volcano hike earlier in the day.",
    ],
  },
  {
    id: "lake-ilopango",
    name: "Lake Ilopango",
    location: "La Paz / San Salvador border",
    description:
      "El Salvador's largest lake, popular for jet-skiing, kayaking, and volcanic island boat tours close to the capital.",
    categories: ["lake", "adventure"],
    area: "san-salvador",
    vibe: "moderate",
    tags: ["lakes", "adventure", "nature"],
    estimatedVisitDuration: "Full day",
    estimatedVisitDays: 1,
    estimatedCost: { minAmount: 20, maxAmount: 60, currency: "USD" },
    latitude: 13.6717,
    longitude: -89.0567,
    practicalConsiderations: [
      "Water-sport rental prices vary significantly by operator — worth comparing on arrival.",
      "Close enough to San Salvador for an easy day trip.",
    ],
  },

  // ── Added to cover nightlife, food, shopping, wellness and family intents ──
  // These entries deliberately omit estimatedCost: no price estimate has been
  // researched for them, so budget scoring treats them as unknown (neutral)
  // and the UI shows no price. Descriptions stick to general, long-standing
  // characteristics of each area rather than specific venues or schedules.
  {
    id: "zona-rosa",
    name: "Zona Rosa",
    location: "San Salvador",
    description:
      "San Salvador's best-known nightlife district, in Colonia San Benito, with bars, clubs and restaurants close together.",
    categories: ["nightlife", "food"],
    area: "san-salvador",
    vibe: "lively",
    tags: ["nightlife", "food"],
    estimatedVisitDuration: "An evening",
    estimatedVisitDays: 0.5,
    latitude: 13.693,
    longitude: -89.241,
    practicalConsiderations: [
      "Busiest from Thursday to Saturday night — check which places are open before heading out.",
      "Use a registered taxi or a ride-hailing app at night rather than walking between areas.",
    ],
  },
  {
    id: "paseo-el-carmen",
    name: "Paseo El Carmen",
    location: "Santa Tecla",
    description:
      "A pedestrian street in Santa Tecla lined with bars, cafés and food stalls, at its liveliest on weekend evenings.",
    categories: ["nightlife", "food"],
    area: "san-salvador",
    vibe: "lively",
    tags: ["nightlife", "food", "culture"],
    estimatedVisitDuration: "An evening",
    estimatedVisitDays: 0.5,
    latitude: 13.6745,
    longitude: -89.2835,
    practicalConsiderations: [
      "Liveliest on Friday and Saturday evenings; much quieter on weekdays.",
      "A more casual, walkable night out than the clubs in San Salvador.",
    ],
  },
  {
    id: "la-gran-via",
    name: "La Gran Vía",
    location: "Antiguo Cuscatlán",
    description:
      "An open-air shopping and dining center on the edge of San Salvador, with restaurants and bars that stay busy into the evening.",
    categories: ["shopping", "food"],
    area: "san-salvador",
    vibe: "moderate",
    tags: ["shopping", "food", "nightlife", "family"],
    estimatedVisitDuration: "Half-day or an evening",
    estimatedVisitDays: 0.5,
    latitude: 13.6795,
    longitude: -89.2525,
    practicalConsiderations: [
      "An easy, modern option for a meal or drinks close to the capital.",
    ],
  },
  {
    id: "centro-historico-san-salvador",
    name: "Centro Histórico de San Salvador",
    location: "San Salvador",
    description:
      "The historic center around Plaza Libertad and Plaza Gerardo Barrios, with the National Palace, the Metropolitan Cathedral and busy street markets.",
    categories: ["history", "culture"],
    area: "san-salvador",
    vibe: "lively",
    tags: ["history", "culture", "shopping", "museums"],
    estimatedVisitDuration: "Half-day",
    estimatedVisitDays: 0.5,
    latitude: 13.6983,
    longitude: -89.191,
    practicalConsiderations: [
      "Best visited in daylight; keep valuables out of sight in the crowded market streets.",
    ],
  },
  {
    id: "mercado-nacional-de-artesanias",
    name: "Mercado Nacional de Artesanías",
    location: "San Salvador",
    description:
      "A handicrafts market with stalls of hammocks, textiles, painted wood in the La Palma style and other Salvadoran crafts.",
    categories: ["shopping", "culture"],
    area: "san-salvador",
    vibe: "moderate",
    tags: ["shopping", "culture"],
    estimatedVisitDuration: "1–2 hours",
    estimatedVisitDays: 0.5,
    latitude: 13.701,
    longitude: -89.229,
    practicalConsiderations: [
      "Prices are often negotiable; carry small US-dollar bills.",
    ],
  },
  {
    id: "olocuilta",
    name: "Olocuilta",
    location: "La Paz",
    description:
      "A town near the international airport known for its rice-flour pupusas, served at a cluster of pupuserías by the highway.",
    categories: ["food"],
    area: "san-salvador",
    vibe: "moderate",
    tags: ["food", "family"],
    estimatedVisitDuration: "1–2 hours",
    estimatedVisitDays: 0.5,
    latitude: 13.57,
    longitude: -89.117,
    practicalConsiderations: [
      "Close to the international airport — an easy first or last stop of a trip.",
    ],
  },
  {
    id: "playa-el-sunzal",
    name: "Playa El Sunzal",
    location: "La Libertad",
    description:
      "A long right-hand point break just west of El Tunco, popular with intermediate and advanced surfers.",
    categories: ["beach", "surf"],
    area: "coast",
    vibe: "moderate",
    tags: ["surfing", "beaches"],
    estimatedVisitDuration: "1–2 days",
    estimatedVisitDays: 2,
    latitude: 13.4985,
    longitude: -89.3985,
    practicalConsiderations: [
      "The main point suits experienced surfers; beginners usually do better with a lesson in El Tunco.",
    ],
  },
  {
    id: "termales-de-santa-teresa",
    name: "Termales de Santa Teresa",
    location: "Ahuachapán",
    description:
      "Geothermal hot-spring pools in the hills near Ahuachapán — a relaxing stop at the end of the Ruta de las Flores.",
    categories: ["wellness", "nature"],
    area: "west",
    vibe: "quiet",
    tags: ["wellness", "relaxation", "nature", "family"],
    estimatedVisitDuration: "Half-day",
    estimatedVisitDays: 0.5,
    latitude: 13.925,
    longitude: -89.855,
    practicalConsiderations: [
      "Check opening hours and entrance fees before going; they can change.",
    ],
  },
  {
    id: "cascadas-de-tamanique",
    name: "Cascadas de Tamanique",
    location: "La Libertad",
    description:
      "A chain of waterfalls and natural pools in the hills above the coast near Tamanique, reached on a guided hike.",
    categories: ["waterfall", "nature", "adventure"],
    area: "coast",
    vibe: "quiet",
    tags: ["waterfalls", "nature", "hiking", "adventure"],
    estimatedVisitDuration: "Half-day",
    estimatedVisitDays: 0.5,
    latitude: 13.585,
    longitude: -89.42,
    practicalConsiderations: [
      "The trail is steep and can be slippery — go with a local guide and proper shoes.",
      "Easy to combine with a stay on the coast around El Tunco.",
    ],
  },
  {
    id: "puerta-del-diablo",
    name: "Puerta del Diablo",
    location: "Planes de Renderos",
    description:
      "Two huge rock formations on a ridge just south of San Salvador, with short trails and wide views over the surrounding valleys.",
    categories: ["nature", "family"],
    area: "san-salvador",
    vibe: "moderate",
    tags: ["nature", "hiking", "family"],
    estimatedVisitDuration: "Half-day",
    estimatedVisitDays: 0.5,
    latitude: 13.628,
    longitude: -89.183,
    practicalConsiderations: [
      "Go early or in the late afternoon for cooler weather; weekends are busy with local families.",
    ],
  },
];
