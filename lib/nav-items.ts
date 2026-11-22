import type { PlanningModule } from "@/lib/planning-state";

export type ModuleNavItem = {
  id: PlanningModule;
  label: string;
  /** Shorter label for the navigation rail and bottom bar, when `label` is too long. */
  navLabel?: string;
  description: string;
  icon: "MessageCircle" | "Sparkles" | "Quote" | "CalendarDays" | "Map";
};

// The workspace modules. The map is the base layer, so it comes first; the
// others open as panels over it, in workflow order.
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
    id: "perspectives",
    label: "Local Perspectives",
    navLabel: "Perspectives",
    description: "Places from synthetic Salvadoran personas",
    icon: "Quote",
  },
  {
    id: "itinerary",
    label: "Itinerary",
    description: "Organize your days",
    icon: "CalendarDays",
  },
];

export const SAMPLE_ITINERARY_HREF = "/trips/surf-and-volcanoes-3d";
