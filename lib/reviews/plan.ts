// How a perspective's place relates to the traveler's current plan.

export type PlanStatus =
  /** On an itinerary day. */
  | "planned"
  /** Approved, waiting to be scheduled. */
  | "approved"
  /** Not in the plan. */
  | "none";

export function planStatus(destinationId: string, approvedIds: string[], plannedIds: string[]): PlanStatus {
  if (plannedIds.includes(destinationId)) return "planned";
  if (approvedIds.includes(destinationId)) return "approved";
  return "none";
}

/**
 * Places a new perspective shouldn't be about: already approved, already on
 * the itinerary, or passed on. (The perspective on screen keeps showing after
 * its place is added, with an "In your plan" state.)
 */
export function perspectiveExclusions(state: {
  approvedIds: string[];
  plannedIds: string[];
  rejectedIds: string[];
}): string[] {
  return Array.from(new Set([...state.approvedIds, ...state.plannedIds, ...state.rejectedIds]));
}
