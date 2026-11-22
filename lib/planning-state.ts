import type { Destination, ItineraryStop, TravelerContext } from "@/types/travel";

/** The modules of the planning workspace. */
export type PlanningModule = "chat" | "suggestions" | "perspectives" | "itinerary" | "map";

export type PlanningInput = {
  travelerContext: TravelerContext;
  suggestedDestinations: Destination[];
  approvedDestinations: Destination[];
  rejectedDestinationIds: string[];
  itineraryStops: ItineraryStop[];
};

export type NextActionKind =
  | "tell-kai"
  | "discover"
  | "approve"
  | "build"
  | "add-unplanned"
  | "review";

export type NextAction = {
  kind: NextActionKind;
  module: PlanningModule;
  title: string;
  detail: string;
  cta: string;
};

export type PlanningState = {
  hasContext: boolean;
  /** Suggestions the traveler hasn't decided on yet (not approved, not passed). */
  pendingSuggestions: Destination[];
  /** Approved destinations that aren't on any itinerary day yet. */
  readyToSchedule: Destination[];
  counts: {
    pending: number;
    shortlisted: number;
    planned: number;
    readyToSchedule: number;
    passed: number;
  };
  nextAction: NextAction;
};

export function hasTravelerContext(context: TravelerContext): boolean {
  return Boolean(
    context.startingLocation ||
      context.durationDays > 0 ||
      context.interests.length > 0 ||
      context.budget ||
      context.travelDates,
  );
}

function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

/**
 * Derives where the traveler is in the planning flow and the single most
 * useful next step. Every destination is in exactly one state: suggested
 * (undecided), ready to schedule (approved but not on a day), or planned.
 */
export function getPlanningState(input: PlanningInput): PlanningState {
  const approvedIds = new Set(input.approvedDestinations.map((d) => d.id));
  const rejectedIds = new Set(input.rejectedDestinationIds);
  const plannedIds = new Set(input.itineraryStops.map((stop) => stop.destinationId));

  const pendingSuggestions = input.suggestedDestinations.filter(
    (d) => !approvedIds.has(d.id) && !rejectedIds.has(d.id),
  );
  const readyToSchedule = input.approvedDestinations.filter((d) => !plannedIds.has(d.id));
  const hasContext = hasTravelerContext(input.travelerContext);

  const counts = {
    pending: pendingSuggestions.length,
    shortlisted: input.approvedDestinations.length,
    planned: input.itineraryStops.length,
    readyToSchedule: readyToSchedule.length,
    passed: input.rejectedDestinationIds.length,
  };

  let nextAction: NextAction;

  if (counts.planned > 0 && counts.readyToSchedule > 0) {
    nextAction = {
      kind: "add-unplanned",
      module: "itinerary",
      title: "Add your new picks to your days",
      detail: `${plural(counts.readyToSchedule, "approved place")} ${
        counts.readyToSchedule === 1 ? "isn't" : "aren't"
      } in your itinerary yet.`,
      cta: "Add to itinerary",
    };
  } else if (counts.planned > 0) {
    nextAction = {
      kind: "review",
      module: "map",
      title: "Your plan is taking shape",
      detail: "Check the route on the map, reorder stops, or ask Kai to refine.",
      cta: "View on map",
    };
  } else if (counts.shortlisted > 0) {
    nextAction = {
      kind: "build",
      module: "itinerary",
      title: "Build your day-by-day plan",
      detail: `${plural(counts.shortlisted, "approved place")} ready to organize into days.`,
      cta: "Build itinerary",
    };
  } else if (counts.pending > 0) {
    nextAction = {
      kind: "approve",
      module: "suggestions",
      title: "Approve the places you like",
      detail: `${plural(counts.pending, "suggestion")} waiting — approve or pass on each.`,
      cta: "Review suggestions",
    };
  } else if (input.suggestedDestinations.length > 0) {
    nextAction = {
      kind: "discover",
      module: "suggestions",
      title: "Get fresh suggestions",
      detail: "You've passed on every current suggestion.",
      cta: "Refresh suggestions",
    };
  } else if (hasContext) {
    nextAction = {
      kind: "discover",
      module: "suggestions",
      title: "See places that fit your trip",
      detail: "Kai will rank destinations against what you've shared.",
      cta: "Show suggestions",
    };
  } else {
    nextAction = {
      kind: "tell-kai",
      module: "chat",
      title: "Tell Kai about your trip",
      detail: "Trip length, where you're flying from, budget, and what you love.",
      cta: "Start chatting",
    };
  }

  return { hasContext, pendingSuggestions, readyToSchedule, counts, nextAction };
}
