export type ChatActionChip = {
  id: string;
  label: string;
  prompt: string;
};

// Conversation starters shown before the traveler has said anything. Each one
// is written so the context extractor picks up a trip length and interests.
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
