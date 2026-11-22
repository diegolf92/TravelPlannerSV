import { findPlace } from "@/lib/places/registry";
import { perspectiveExclusions, planStatus, type PlanStatus } from "@/lib/reviews/plan";
import { selectPerspective, type PerspectiveFilter, type Selection } from "@/lib/reviews/select";
import type { Perspective } from "@/lib/reviews/types";
import { isDesktopViewport } from "@/components/workspace/use-planning";
import { useKaiStore } from "@/lib/store";
import { useTravelStore } from "@/stores/travel-store";
import type { Destination } from "@/types/travel";

// Local Perspectives operations shared by the panel, the chat and the map.
// They read the latest store state at call time (like planning-actions.ts).

let poolPromise: Promise<Perspective[]> | null = null;

/**
 * Loads the generated perspectives on first use (a separate chunk, so the
 * workspace doesn't pay for it until Local Perspectives is opened). Only
 * perspectives about places in KAI's verified registry are kept.
 */
export function loadPerspectivePool(): Promise<Perspective[]> {
  poolPromise ??= import("@/lib/reviews/data/perspectives.json")
    .then((mod) => (mod.default as unknown as Perspective[]).filter((p) => findPlace(p.destinationId)))
    .catch((error: unknown) => {
      poolPromise = null; // allow a retry
      throw error;
    });
  return poolPromise;
}

function planIds() {
  const state = useTravelStore.getState();
  return {
    approvedIds: state.approvedDestinations.map((d) => d.id),
    plannedIds: state.itineraryStops.map((s) => s.destinationId),
    rejectedIds: state.rejectedDestinationIds,
  };
}

/** Tells the map which place (and persona department) the panel is showing. */
function previewOnMap(perspective: Perspective | undefined) {
  useKaiStore
    .getState()
    .setPerspectivePreview(
      perspective ? { destinationId: perspective.destinationId, personaDepartment: perspective.persona.department } : null,
    );
}

/**
 * Picks and shows the next perspective for the current filter. Returns the
 * selection (with a fallback reason when it doesn't exactly fit the filter),
 * or null when nothing is left.
 */
export function showNextPerspective(pool: Perspective[]): Selection | null {
  const state = useTravelStore.getState();
  const selection = selectPerspective({
    pool,
    findPlace,
    filter: state.perspectiveFilter,
    dismissedIds: state.dismissedPerspectiveIds,
    history: state.perspectiveHistory,
    excludeDestinationIds: perspectiveExclusions(planIds()),
    interests: state.travelerContext.interests,
    // A fresh seed per request: "Another perspective" should feel random,
    // while the selection itself stays a pure, testable function.
    seed: Math.floor(Math.random() * 2 ** 31),
  });
  if (selection) state.showPerspective(selection.perspective.id);
  else useTravelStore.setState({ currentPerspectiveId: null });
  useKaiStore.getState().setPerspectiveNotice(selection ? selection.fallback : "empty");
  previewOnMap(selection?.perspective);
  return selection;
}

/** Makes sure a perspective is on screen (after a reload, or the first time the panel opens). */
export function ensurePerspective(pool: Perspective[]): void {
  const state = useTravelStore.getState();
  const current = pool.find((p) => p.id === state.currentPerspectiveId);
  if (current && !state.dismissedPerspectiveIds.includes(current.id)) {
    previewOnMap(current);
    return;
  }
  showNextPerspective(pool);
}

/** Changes the view (surprise / beyond the capital / a region) and shows a matching perspective. */
export function changePerspectiveFilter(filter: PerspectiveFilter, pool: Perspective[]): Selection | null {
  useTravelStore.getState().setPerspectiveFilter(filter);
  return showNextPerspective(pool);
}

/** Dismisses the perspective on screen and shows another. */
export function dismissPerspective(perspectiveId: string, pool: Perspective[]): Selection | null {
  useTravelStore.getState().dismissPerspective(perspectiveId);
  return showNextPerspective(pool);
}

/**
 * Adds a perspective's place to the plan through the normal approval flow:
 * it lands in the itinerary's "ready to schedule" tray, exactly like an
 * approved suggestion. Never duplicates a place already approved or planned.
 */
export function addPerspectivePlaceToPlan(destination: Destination): PlanStatus {
  const ids = planIds();
  const before = planStatus(destination.id, ids.approvedIds, ids.plannedIds);
  if (before === "none") useTravelStore.getState().approveDestination(destination);
  return before;
}

/**
 * Opens Local Perspectives (from the chat or elsewhere), optionally switching
 * its view. Desktop opens the panel; small screens show it as the sheet.
 */
export async function openLocalPerspectives(
  filter?: PerspectiveFilter,
  options: { destinationId?: string } = {},
): Promise<void> {
  const ui = useKaiStore.getState();
  if (isDesktopViewport()) ui.openPanel("perspectives");
  else ui.setMobilePanel("perspectives");
  try {
    const pool = await loadPerspectivePool();
    if (options.destinationId && showPerspectiveAbout(options.destinationId, pool)) return;
    if (filter) changePerspectiveFilter(filter, pool);
    else ensurePerspective(pool);
  } catch {
    // The panel shows its own loading error and retry.
  }
}

/**
 * Shows a perspective about one place (e.g. from a suggestion card): one not
 * seen yet if possible, never a dismissed one. Returns false if there is none.
 */
export function showPerspectiveAbout(destinationId: string, pool: Perspective[]): boolean {
  const state = useTravelStore.getState();
  const about = pool.filter((p) => p.destinationId === destinationId && !state.dismissedPerspectiveIds.includes(p.id));
  const pick = about.find((p) => !state.perspectiveHistory.includes(p.id)) ?? about[0];
  if (!pick) return false;
  state.showPerspective(pick.id);
  useKaiStore.getState().setPerspectiveNotice(null);
  previewOnMap(pick);
  return true;
}
