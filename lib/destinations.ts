export type DestinationCategory =
  | "Beaches"
  | "Volcanoes"
  | "Colonial towns"
  | "Coffee";

export type DestinationIconName =
  | "Waves"
  | "Mountain"
  | "Landmark"
  | "Coffee"
  | "Sunrise";

export type LocalPickInfo = {
  name: string;
  role: string;
  quote: string;
  neighborhood: string;
};

export type GoodToKnowInfo = {
  bestTime: string;
  cost: string;
  gettingThere: string;
  safety: string;
};

export type Destination = {
  id: string;
  name: string;
  region: string;
  category: DestinationCategory;
  iconName: DestinationIconName;
  rating: number;
  duration: string;
  summary: string;
  description: string;
  coordinates: [number, number];
  image?: string;
  featured?: boolean;
  pickedThisWeek?: boolean;
  localPick?: LocalPickInfo;
  goodToKnow: GoodToKnowInfo;
  nearbyIds: string[];
};

export const DESTINATION_FILTERS: Array<"All" | DestinationCategory> = [
  "All",
  "Beaches",
  "Volcanoes",
  "Colonial towns",
  "Coffee",
];

export const DESTINATIONS: Destination[] = [
  {
    id: "santa-ana-volcano",
    name: "Santa Ana Volcano (Ilamatepec)",
    region: "Santa Ana · Volcanoes",
    category: "Volcanoes",
    iconName: "Mountain",
    rating: 4.9,
    duration: "1 day",
    summary: "Steep volcanic climb to a bright turquoise crater lake above cloud forest.",
    description:
      "Start at dawn from the San Blas trailhead with local mountain guides. The hike climbs through cool cloud forest before opening onto windy volcanic ridges and an acid crater lake below.",
    coordinates: [13.8536, -89.6294],
    image: undefined,
    featured: true,
    pickedThisWeek: true,
    localPick: {
      name: "Carlos Mejía",
      role: "Mountain guide in Cerro Verde",
      quote:
        "Leave before 7:30 am so you hit the crater rim before mountain clouds roll in and wind picks up.",
      neighborhood: "Cerro Verde",
    },
    goodToKnow: {
      bestTime: "7:30 am – 1:00 pm, Dec to Apr",
      cost: "$6 entry + required local guide (~$5–$10 per group)",
      gettingThere: "45 min drive from Lake Coatepeque; park at San Blas ranger station",
      safety: "Hike with the official guide group, bring 2L water, windbreaker, and grip shoes",
    },
    nearbyIds: ["coatepeque-lake", "juayua", "ataco"],
  },
  {
    id: "el-tunco",
    name: "El Tunco Beach",
    region: "La Libertad · Surf Town",
    category: "Beaches",
    iconName: "Waves",
    rating: 4.8,
    duration: "2–3 days",
    summary: "Black-sand cove, consistent point breaks, and relaxed evenings by the tide.",
    description:
      "A compact coastal village named for the sea rock shaped like a pig. Mornings belong to surfers and tide pools; late afternoons bring ocean breeze and casual seafood spots along the main lane.",
    coordinates: [13.4922, -89.3833],
    image: undefined,
    featured: false,
    pickedThisWeek: true,
    localPick: {
      name: "Andrea Rivas",
      role: "Surf instructor in El Tunco",
      quote:
        "Low-to-mid tide on the right gives clean long rides without crowds if you paddle out at first light.",
      neighborhood: "Playa El Tunco",
    },
    goodToKnow: {
      bestTime: "6:30 am surf sessions · sunsets around 5:40 pm",
      cost: "Free beach access · surf board rentals ~$15–$20/day",
      gettingThere: "45 min south of San Salvador via Carretera al Puerto",
      safety: "Watch rip currents near river mouth and rocks; keep valuables locked up",
    },
    nearbyIds: ["el-zonte", "suchitoto"],
  },
  {
    id: "coatepeque-lake",
    name: "Lake Coatepeque",
    region: "Santa Ana · Crater Lake",
    category: "Volcanoes",
    iconName: "Sunrise",
    rating: 4.8,
    duration: "1–2 days",
    summary: "Deep volcanic caldera lake with calm mornings, lakeside decks, and boat rides.",
    description:
      "Formed inside an ancient volcanic caldera, the lake shifts from deep cobalt in the morning to warm slate blue by late afternoon. Lakeside restaurants serve fresh lake fish and cold drinks right by the water.",
    coordinates: [13.8644, -89.5469],
    image: undefined,
    featured: false,
    pickedThisWeek: true,
    localPick: {
      name: "Mateo Escobar",
      role: "Boat operator at Lake Coatepeque",
      quote:
        "Take a boat out around 8:00 am when the water is glassy and you can see straight down the shoreline.",
      neighborhood: "El Congo shore",
    },
    goodToKnow: {
      bestTime: "Mornings for calm water · late afternoon for breeze",
      cost: "Lakeside day passes ~$5–$12 · boat rides from $15",
      gettingThere: "1 hr from San Salvador; steep winding access roads from the highway",
      safety: "Check depth drops quickly near volcanic walls; wear a life vest on boats",
    },
    nearbyIds: ["santa-ana-volcano", "juayua", "ataco"],
  },
  {
    id: "juayua",
    name: "Juayúa",
    region: "Sonsonate · Ruta de las Flores",
    category: "Colonial towns",
    iconName: "Landmark",
    rating: 4.7,
    duration: "1 day",
    summary: "Cool highland town known for weekend food stalls, church plaza, and waterfall trails.",
    description:
      "Set along the Ruta de las Flores at around 1,000 meters elevation, Juayúa blends a lively central park and whitewashed church with misty trails to nearby Los Chorros de la Calera waterfalls.",
    coordinates: [13.8419, -89.7478],
    image: undefined,
    featured: false,
    pickedThisWeek: true,
    localPick: {
      name: "Sofía Hernández",
      role: "Weekend market cook in Juayúa",
      quote:
        "Locals say go to the plaza on Sunday morning for fresh pupusas revueltas and yuca frita before the midday rush.",
      neighborhood: "Parque Central",
    },
    goodToKnow: {
      bestTime: "Saturdays & Sundays for food stalls · mornings for waterfall walks",
      cost: "Free town walk · local plates ~$3–$8",
      gettingThere: "1 hr 45 min from San Salvador along CA-8",
      safety: "Take a local guide for forest waterfall paths; bring light rain gear",
    },
    nearbyIds: ["ataco", "santa-ana-volcano", "coatepeque-lake"],
  },
  {
    id: "ataco",
    name: "Concepción de Ataco",
    region: "Ahuachapán · Ruta de las Flores",
    category: "Coffee",
    iconName: "Coffee",
    rating: 4.8,
    duration: "1–2 days",
    summary: "Cobblestone streets, painted murals, and family coffee farms in the cool hills.",
    description:
      "Tucked into the Apaneca-Ilamatepec mountain range, Ataco moves at an unhurried pace with colorful wall murals, small artisan workshops, and high-altitude coffee fincas just outside town.",
    coordinates: [13.8719, -89.8489],
    image: undefined,
    featured: false,
    pickedThisWeek: false,
    localPick: {
      name: "Don Ramiro Tobar",
      role: "Coffee roaster & grower near Ataco",
      quote:
        "High-grown Bourbon tastes sweeter and cleaner when you visit the finca and see how the cherries are dried.",
      neighborhood: "Cantón El Limón",
    },
    goodToKnow: {
      bestTime: "Nov to Feb for coffee harvest & crisp highland evenings",
      cost: "Coffee farm tastings ~$10–$20 · town stroll free",
      gettingThere: "2 hrs west of San Salvador; paved mountain road",
      safety: "Cobblestones can be slick when damp; evenings cool down quickly",
    },
    nearbyIds: ["juayua", "santa-ana-volcano", "coatepeque-lake"],
  },
  {
    id: "el-zonte",
    name: "El Zonte",
    region: "La Libertad · Pacific Coast",
    category: "Beaches",
    iconName: "Waves",
    rating: 4.7,
    duration: "2 days",
    summary: "Quieter surf break, dark volcanic sand, and unhurried coastal mornings.",
    description:
      "Just minutes past El Tunco, El Zonte feels slower and more spread out, with a wide shoreline, river mouth swells, and small surf cabins shaded by almond trees.",
    coordinates: [13.4975, -89.4356],
    image: undefined,
    featured: false,
    pickedThisWeek: false,
    localPick: {
      name: "Diego Castaneda",
      role: "Local surfer & lifeguard in El Zonte",
      quote:
        "A favorite among surfers in El Zonte is checking the river bar early before the afternoon sea breeze turns it bumpy.",
      neighborhood: "Playa El Zonte",
    },
    goodToKnow: {
      bestTime: "Early morning or late afternoon · dry season Nov to Apr",
      cost: "Free beach access · casual meals ~$5–$12",
      gettingThere: "50 min from San Salvador; 10 min west of El Tunco",
      safety: "Strong ocean currents; stick to marked swimming zones",
    },
    nearbyIds: ["el-tunco", "coatepeque-lake"],
  },
  {
    id: "suchitoto",
    name: "Suchitoto",
    region: "Cuscatlán · Colonial Town",
    category: "Colonial towns",
    iconName: "Landmark",
    rating: 4.7,
    duration: "1 day",
    summary: "Cobblestone colonial streets, indigo craft traditions, and views toward Lake Suchitlán.",
    description:
      "Perched above Lake Suchitlán in central El Salvador, Suchitoto preserves colonial architecture, quiet plazas, and local workshops working with traditional natural dyes like añil.",
    coordinates: [13.9394, -89.0272],
    image: undefined,
    featured: false,
    pickedThisWeek: false,
    localPick: {
      name: "Marta Zelaya",
      role: "Indigo artisan in Suchitoto",
      quote:
        "Walk the side streets before 9:00 am while neighbors sweep their doorways and the town is still cool.",
      neighborhood: "Barrio El Calvario",
    },
    goodToKnow: {
      bestTime: "Mornings & late afternoons to avoid midday heat",
      cost: "Town streets free · craft workshops & lake boats ~$5–$15",
      gettingThere: "1 hr 15 min northeast of San Salvador",
      safety: "Well-lit central plaza; stick to main routes after dark",
    },
    nearbyIds: ["el-tunco", "juayua"],
  },
];
