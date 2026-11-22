"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useRouter } from "next/navigation";
import { getPlanningState, type PlanningModule } from "@/lib/planning-state";
import { useKaiStore } from "@/lib/store";
import { useTravelStore } from "@/stores/travel-store";

export const CHAT_INPUT_ID = "kai-chat-input";

const DESKTOP_QUERY = "(min-width: 1024px)";

/** Desktop shows panels side by side over the map; smaller screens show one sheet at a time. */
export function isDesktopViewport(): boolean {
  return typeof window !== "undefined" && window.matchMedia(DESKTOP_QUERY).matches;
}

/** Derived planning state (counts, pending/ready lists, next action) for the current session. */
export function usePlanningState() {
  const travelerContext = useTravelStore((s) => s.travelerContext);
  const suggestedDestinations = useTravelStore((s) => s.suggestedDestinations);
  const approvedDestinations = useTravelStore((s) => s.approvedDestinations);
  const rejectedDestinationIds = useTravelStore((s) => s.rejectedDestinationIds);
  const itineraryStops = useTravelStore((s) => s.itineraryStops);

  return useMemo(
    () =>
      getPlanningState({
        travelerContext,
        suggestedDestinations,
        approvedDestinations,
        rejectedDestinationIds,
        itineraryStops,
      }),
    [
      travelerContext,
      suggestedDestinations,
      approvedDestinations,
      rejectedDestinationIds,
      itineraryStops,
    ],
  );
}

/**
 * Brings a module into view. The map is always the base layer, so "map"
 * means "frame the plan" (and, on small screens, close the open sheet).
 * Other modules open as a panel on desktop or as the sheet on small screens.
 * From another page it returns to the workspace first.
 */
export function useModuleNavigation() {
  const router = useRouter();
  const pathname = usePathname();

  return useCallback(
    (module: PlanningModule, options: { focusInput?: boolean } = {}) => {
      const ui = useKaiStore.getState();
      const desktop = isDesktopViewport();

      if (module === "map") {
        if (!desktop) ui.setMobilePanel(null);
        ui.requestFit();
      } else if (desktop) {
        ui.openPanel(module);
      } else {
        ui.setMobilePanel(module);
      }

      if (pathname !== "/plan") {
        router.push("/plan");
        return;
      }

      if (module === "chat" && options.focusInput) {
        requestAnimationFrame(() => {
          document.getElementById(CHAT_INPUT_ID)?.focus({ preventScroll: true });
        });
      }
    },
    [pathname, router],
  );
}

/**
 * Highlights a destination in the lists and flies the map to it. On small
 * screens the sheet closes so the marker and its popup have the whole map;
 * the sheet stays mounted, so reopening it from the nav restores it as it was.
 */
export function useFocusOnMap() {
  return useCallback((destinationId: string) => {
    const ui = useKaiStore.getState();
    ui.focusDestination(destinationId);
    if (!isDesktopViewport()) ui.setMobilePanel(null);
  }, []);
}
