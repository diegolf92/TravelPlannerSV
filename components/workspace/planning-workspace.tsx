"use client";

import { useRef } from "react";
import { ChatPanel } from "@/components/chat/chat-panel";
import { SuggestionsPanel } from "@/components/discovery/suggestions-panel";
import { ItineraryPlanner } from "@/components/itinerary/itinerary-planner";
import { PerspectivesPanel } from "@/components/perspectives/perspectives-panel";
import { useKaiStore, type PanelId } from "@/lib/store";
import { MapCanvas } from "./map-canvas";
import { TripStatusBar } from "./trip-status-bar";
import { useMapInsets } from "./use-map-insets";
import { WorkspacePanel } from "./workspace-panel";

/**
 * Map-first planning workspace. The map fills the whole canvas and never
 * goes away; CHAT, SUGGESTIONS and ITINERARY float above it as panels.
 *
 * Desktop (lg+): chat docks on the left, suggestions and itinerary on the
 * right (stacked, or side by side on 2xl). Any combination can be open; each
 * minimizes back to the rail. Small screens: one module at a time as a
 * bottom sheet (half or full height) over the map; closing it returns to the
 * map. Each panel is rendered once and only re-positioned per breakpoint, so
 * drafts and scroll positions survive minimizing and resizing.
 */
export function PlanningWorkspace() {
  const openPanels = useKaiStore((s) => s.openPanels);
  const mobilePanel = useKaiStore((s) => s.mobilePanel);
  const sheetExpanded = useKaiStore((s) => s.mobileSheetExpanded);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const insets = useMapInsets(canvasRef);

  const isOpenOnDesktop = (panel: PanelId) => openPanels.includes(panel);

  function placement(panel: PanelId): string {
    const mobile =
      mobilePanel === panel
        ? `max-lg:absolute max-lg:inset-x-2 max-lg:bottom-2 max-lg:flex ${
            sheetExpanded ? "max-lg:top-2" : "max-lg:h-[58%]"
          }`
        : "max-lg:hidden";
    const desktop = isOpenOnDesktop(panel) ? "lg:flex" : "lg:hidden";
    return `${mobile} ${desktop} pointer-events-auto min-h-0`;
  }

  // Suggestions and Local Perspectives share the first right-hand slot (one at a time).
  const bothRightPanels =
    (isOpenOnDesktop("suggestions") || isOpenOnDesktop("perspectives")) && isOpenOnDesktop("itinerary");
  const firstRightSlot = `lg:col-start-3 lg:row-start-2 lg:w-[360px] xl:w-[400px] ${
    bothRightPanels ? "lg:row-span-1 2xl:row-span-2" : "lg:row-span-2"
  }`;

  return (
    <div
      ref={canvasRef}
      className="relative isolate h-[calc(100dvh-var(--kai-mobile-header-h)-var(--kai-mobile-nav-h))] overflow-hidden lg:h-screen"
    >
      <MapCanvas insets={insets} />

      <div className="pointer-events-none absolute inset-0 z-20 flex flex-col p-2 sm:p-3 lg:grid lg:grid-cols-[auto_minmax(0,1fr)_auto_auto] lg:grid-rows-[auto_minmax(0,1fr)_minmax(0,1fr)] lg:gap-3 lg:p-4">
        {/* Small screens show one thing at a time over the map: an open sheet
            takes the status bar's place, so the map keeps a usable strip in
            which suggested places are framed (instead of behind the sheet). */}
        <div
          data-map-occluder
          className={`pointer-events-auto rounded-[20px] border border-line bg-navy/90 backdrop-blur-md shadow-xl lg:col-span-4 ${
            mobilePanel ? "max-lg:hidden" : ""
          }`}
        >
          <TripStatusBar />
        </div>

        <section
          id="panel-chat"
          data-map-occluder
          aria-labelledby="panel-chat-title"
          className={`${placement("chat")} lg:col-start-1 lg:row-start-2 lg:row-span-2 lg:w-[340px] xl:w-[380px]`}
        >
          <WorkspacePanel panel="chat" scrollBody={false}>
            <ChatPanel />
          </WorkspacePanel>
        </section>

        <section
          id="panel-suggestions"
          data-map-occluder
          aria-labelledby="panel-suggestions-title"
          className={`${placement("suggestions")} ${firstRightSlot}`}
        >
          <WorkspacePanel panel="suggestions">
            <SuggestionsPanel />
          </WorkspacePanel>
        </section>

        <section
          id="panel-perspectives"
          data-map-occluder
          aria-labelledby="panel-perspectives-title"
          className={`${placement("perspectives")} ${firstRightSlot}`}
        >
          <WorkspacePanel panel="perspectives">
            <PerspectivesPanel />
          </WorkspacePanel>
        </section>

        <section
          id="panel-itinerary"
          data-map-occluder
          aria-labelledby="panel-itinerary-title"
          className={`${placement("itinerary")} lg:w-[360px] xl:w-[400px] ${
            bothRightPanels
              ? "lg:col-start-3 lg:row-start-3 2xl:col-start-4 2xl:row-start-2 2xl:row-span-2"
              : "lg:col-start-3 lg:row-start-2 lg:row-span-2"
          }`}
        >
          <WorkspacePanel panel="itinerary">
            <ItineraryPlanner />
          </WorkspacePanel>
        </section>
      </div>
    </div>
  );
}
