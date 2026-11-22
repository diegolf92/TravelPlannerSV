export type HeroSlide = {
  src: string;
  place: string;
  region: string;
  alt: string;
};

export type Experience = {
  label: string;
  image: string;
  prompt: string;
};

export type Step = {
  number: string;
  title: string;
  body: string;
};

export type Stat = {
  to: number;
  suffix?: string;
  separator?: string;
  label: string;
};

export const HERO_SLIDES: HeroSlide[] = [
  {
    src: "/images/home/hero-1-el-tunco.jpg",
    place: "El Tunco",
    region: "La Libertad",
    alt: "The rock at El Tunco beach at sunset",
  },
  {
    src: "/images/home/hero-2-santa-ana.jpg",
    place: "Santa Ana Volcano",
    region: "Santa Ana",
    alt: "Crater and turquoise lagoon at the summit of Santa Ana Volcano",
  },
  {
    src: "/images/home/hero-3-ruta-flores.jpg",
    place: "Zacatecoluca",
    region: "La Paz",
    alt: "Aerial view of Zacatecoluca's colonial church and streets",
  },
  {
    src: "/images/home/hero-4-coatepeque.jpg",
    place: "Lake Coatepeque",
    region: "Santa Ana",
    alt: "Fishing boat on the still water of Lake Coatepeque",
  },
];

export const ROTATING_INTERESTS: string[] = [
  "surf at sunrise",
  "a volcano hike",
  "coffee farms",
  "colonial towns",
  "pupusas at night",
];

export const QUICK_PROMPTS: string[] = [
  "3 days of surf & pupusas",
  "Volcano + coffee weekend",
  "First time in El Salvador",
];

export const STATS: Stat[] = [
  {
    to: 307,
    label: "km of Pacific coast",
  },
  {
    to: 20,
    suffix: "+",
    label: "volcanoes",
  },
  {
    to: 21041,
    separator: ",",
    label: "km² in total",
  },
];

export const EXPERIENCES: Experience[] = [
  {
    label: "Surf",
    image: "/images/home/exp-surf.jpg",
    prompt: "I want to surf. Plan me a few days on the coast.",
  },
  {
    label: "Volcanoes",
    image: "/images/home/exp-volcanes.jpg",
    prompt: "I want to hike volcanoes. What should I see?",
  },
  {
    label: "Coffee",
    image: "/images/home/exp-cafe.jpg",
    prompt: "I want to visit coffee farms and mountain towns.",
  },
  {
    label: "Colonial towns",
    image: "/images/home/exp-suchitoto.jpg",
    prompt: "I want to see colonial towns like Suchitoto and Juayúa.",
  },
  {
    label: "Pupusas",
    image: "/images/home/exp-pupusas.jpg",
    prompt: "I want to eat like a local. Where are the best pupusas?",
  },
];

export const STEPS: Step[] = [
  {
    number: "01",
    title: "Tell Kai what you love",
    body: "Surf, hikes, coffee, food, how many days. Write it like a text to a friend.",
  },
  {
    number: "02",
    title: "Keep what fits",
    body: "Kai suggests real places on the map. Approve the ones you like, pass on the rest.",
  },
  {
    number: "03",
    title: "Get your days in order",
    body: "Your picks become a day-by-day itinerary with the route on the map.",
  },
];
