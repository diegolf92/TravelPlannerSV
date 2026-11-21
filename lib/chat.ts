export type ChatActionChip = {
  id: string;
  label: string;
  prompt: string;
};

export type ChatItineraryProposal = {
  tripId: string;
  title: string;
  subtitle: string;
  highlights: string[];
};

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  destinationIds?: string[];
  itineraryProposal?: ChatItineraryProposal;
  actions?: ChatActionChip[];
};

export const HOME_QUICK_PROMPTS: ChatActionChip[] = [
  {
    id: "qp-surf-volcano",
    label: "3-day surf & volcano mix",
    prompt: "Plan a 3-day trip mixing surf on the coast with a volcano hike and local food.",
  },
  {
    id: "qp-coffee-towns",
    label: "Coffee & colonial towns",
    prompt: "Show me quiet towns, coffee farms, and local spots in the cool hills.",
  },
  {
    id: "qp-beginner-surf",
    label: "Calm surf & beach days",
    prompt: "Where can I spend two relaxed beach days with good local tips?",
  },
  {
    id: "qp-weekend-lake",
    label: "Crater lake & views",
    prompt: "Give me a weekend plan around volcanoes and a crater lake.",
  },
];

export const INITIAL_CHAT_MESSAGES: ChatMessage[] = [
  {
    id: "msg-user-1",
    role: "user",
    content:
      "I have 3 days in El Salvador. I want a morning surf session, a volcano hike, and real local spots—not tourist traps.",
  },
  {
    id: "msg-kai-1",
    role: "assistant",
    content:
      "Carlos, Andrea, and Mateo helped shape this 3-day flow so you get clean early surf, clear crater views before clouds build, and unhurried stops along the way.",
    destinationIds: ["el-tunco", "santa-ana-volcano", "coatepeque-lake"],
    itineraryProposal: {
      tripId: "surf-and-volcanoes-3d",
      title: "3 days of surf & volcanoes",
      subtitle: "Day 1 El Tunco · Day 2 Santa Ana Volcano & Lake Coatepeque · Day 3 Ruta de las Flores",
      highlights: [
        "7:00 am paddle out before coastal winds pick up",
        "Early trail start at Santa Ana Volcano with local guides",
        "Afternoon boat and lakeside stop at Lake Coatepeque",
      ],
    },
    actions: [
      {
        id: "act-cheaper",
        label: "Make it cheaper",
        prompt: "Keep the same stops but suggest lower-cost local food and transport options.",
      },
      {
        id: "act-beach",
        label: "Add a beach day",
        prompt: "Add a relaxed beach afternoon at El Zonte to slow down the pace.",
      },
      {
        id: "act-save",
        label: "Save itinerary",
        prompt: "Save this 3 days of surf & volcanoes itinerary to My Trips.",
      },
    ],
  },
];
