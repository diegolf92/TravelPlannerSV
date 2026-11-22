"use client";

import { create } from "zustand";
import type { PlanningModule } from "@/lib/planning-state";
import type { SelectionFallback } from "@/lib/reviews/select";

/** The modules that open as panels over the map (the map itself is always there). */
export type PanelId = Exclude<PlanningModule, "map">;

/**
 * Panels that share one desktop slot (both are "places to consider" lists on
 * the right): opening one minimizes the other.
 */
const SHARED_SLOT: PanelId[][] = [["suggestions", "perspectives"]];

function withPanel(open: PanelId[], panel: PanelId): PanelId[] {
  const rivals = SHARED_SLOT.find((group) => group.includes(panel))?.filter((p) => p !== panel) ?? [];
  return [...open.filter((p) => !rivals.includes(p)), panel];
}

/** The place the Local Perspectives panel is showing, so the map can pin it. */
export type PerspectivePreview = {
  destinationId: string;
  /** Department the synthetic persona is from (approximate highlight on the map). */
  personaDepartment: string;
};

// Transient UI state only (not persisted). The traveler's actual planning
// session lives in stores/travel-store.ts.
type KaiUiStore = {
  /** Desktop: panels currently open over the map (several can coexist). */
  openPanels: PanelId[];
  /** Mobile: the one module shown as a sheet over the map, or null for the map alone. */
  mobilePanel: PanelId | null;
  /** Mobile: whether that sheet is expanded to full height. */
  mobileSheetExpanded: boolean;
  /** Destination highlighted across the lists and the map. */
  focusedDestinationId: string | null;
  /** Bumped on every focus request so re-selecting the same place re-centers the map. */
  focusRequest: number;
  /** Bumped to ask the map to frame the whole plan again. */
  fitRequest: number;
  toastMessage: string | null;
  /** A message typed on the home page; the chat sends it once /plan opens. */
  pendingPrompt: string | null;
  setPendingPrompt: (prompt: string | null) => void;
  perspectivePreview: PerspectivePreview | null;
  setPerspectivePreview: (preview: PerspectivePreview | null) => void;
  /** Why the perspective on screen doesn't exactly fit the chosen view ("empty" = nothing left). */
  perspectiveNotice: SelectionFallback | "empty";
  setPerspectiveNotice: (notice: SelectionFallback | "empty") => void;
  openPanel: (panel: PanelId) => void;
  closePanel: (panel: PanelId) => void;
  togglePanel: (panel: PanelId) => void;
  closeAllPanels: () => void;
  setMobilePanel: (panel: PanelId | null) => void;
  setMobileSheetExpanded: (expanded: boolean) => void;
  focusDestination: (destinationId: string) => void;
  requestFit: () => void;
  showToast: (msg: string) => void;
  clearToast: () => void;
};

let toastTimer: ReturnType<typeof setTimeout> | undefined;

export const useKaiStore = create<KaiUiStore>((set) => ({
  openPanels: ["chat"],
  mobilePanel: null,
  mobileSheetExpanded: false,
  focusedDestinationId: null,
  focusRequest: 0,
  fitRequest: 0,
  toastMessage: null,
  pendingPrompt: null,
  setPendingPrompt: (prompt) => set({ pendingPrompt: prompt }),
  perspectivePreview: null,

  setPerspectivePreview: (preview) => set({ perspectivePreview: preview }),

  perspectiveNotice: null,
  setPerspectiveNotice: (notice) => set({ perspectiveNotice: notice }),

  openPanel: (panel) =>
    set((state) =>
      state.openPanels.includes(panel) ? state : { openPanels: withPanel(state.openPanels, panel) },
    ),

  closePanel: (panel) =>
    set((state) => ({ openPanels: state.openPanels.filter((p) => p !== panel) })),

  togglePanel: (panel) =>
    set((state) => ({
      openPanels: state.openPanels.includes(panel)
        ? state.openPanels.filter((p) => p !== panel)
        : withPanel(state.openPanels, panel),
    })),

  closeAllPanels: () => set({ openPanels: [] }),

  setMobilePanel: (panel) => set({ mobilePanel: panel, mobileSheetExpanded: false }),

  setMobileSheetExpanded: (expanded) => set({ mobileSheetExpanded: expanded }),

  focusDestination: (destinationId) =>
    set((state) => ({
      focusedDestinationId: destinationId,
      focusRequest: state.focusRequest + 1,
    })),

  requestFit: () => set((state) => ({ fitRequest: state.fitRequest + 1 })),

  showToast: (msg) => {
    if (toastTimer) clearTimeout(toastTimer);
    set({ toastMessage: msg });
    toastTimer = setTimeout(() => {
      set({ toastMessage: null });
    }, 2600);
  },

  clearToast: () => set({ toastMessage: null }),
}));
