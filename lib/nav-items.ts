import type { PlanningModule } from "@/lib/planning-state";

export type ModuleNavItem = {
  id: PlanningModule;
  label: string;
  description: string;
  icon: "MessageCircle" | "Sparkles" | "CalendarDays" | "Map";
};

// The workspace modules. The map is the base layer, so it comes first; the
// other three open as panels over it, in workflow order.
export const PLANNING_MODULES: ModuleNavItem[] = [
  {
    id: "map",
    label: "Map",
    description: "See your whole plan",
    icon: "Map",
  },
  {
    id: "chat",
    label: "Chat",
    description: "Tell Kai about your trip",
    icon: "MessageCircle",
  },
  {
    id: "suggestions",
    label: "Suggestions",
    description: "Approve or pass on places",
    icon: "Sparkles",
  },
  {
    id: "itinerary",
    label: "Itinerary",
    description: "Organize your days",
    icon: "CalendarDays",
  },
];

export const SAMPLE_ITINERARY_HREF = "/trips/surf-and-volcanoes-3d";
