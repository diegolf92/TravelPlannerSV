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
// precision) suitable for placing a point on a map — not precise GPS pins,
// and not used for distance or routing calculations anywhere in the app.
export const destinationCatalog: Destination[] = [
  {
    id: "el-tunco",
    name: "El Tunco Beach",
    location: "La Libertad",
    description:
      "A laid-back Pacific surf village with volcanic black-sand shores, beachfront hostels, and golden sunsets.",
    categories: ["beach", "surf", "nightlife"],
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
    tags: ["nature", "hiking", "adventure"],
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
    tags: ["history", "culture"],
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
    tags: ["history", "culture"],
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
    tags: ["culture", "history", "colonial-town", "relaxation"],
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
    tags: ["culture", "colonial-town", "coffee", "food"],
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
    tags: ["coffee", "food", "hiking", "nature"],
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
    tags: ["lake", "nature", "relaxation", "family"],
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
    tags: ["lake", "adventure", "nature"],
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
];
