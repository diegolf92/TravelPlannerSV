"use client";

import type { PlanningModule } from "@/lib/planning-state";
import { usePlanningState } from "@/components/workspace/use-planning";
import { useTravelStore } from "@/stores/travel-store";

/** Short live status for each module, shown in the navigation. */
export function useModuleMeta(): Record<PlanningModule, { status: string; badge?: number }> {
  const messageCount = useTravelStore((s) => s.conversationMessages.length);
  const perspectivesSeen = useTravelStore((s) => s.perspectiveHistory.length);
  const { counts } = usePlanningState();
  const pinned = counts.pending + counts.shortlisted;

  return {
    chat: { status: messageCount > 0 ? "In progress" : "Start here" },
    suggestions: {
      status: counts.pending > 0 ? `${counts.pending} to review` : "Nothing waiting",
      badge: counts.pending || undefined,
    },
    perspectives: {
      status: perspectivesSeen > 0 ? `${perspectivesSeen} explored · synthetic personas` : "Not sure where to go?",
    },
    itinerary: {
      status:
        counts.planned > 0
          ? `${counts.planned} ${counts.planned === 1 ? "stop" : "stops"}${
              counts.readyToSchedule > 0 ? ` · ${counts.readyToSchedule} to add` : ""
            }`
          : counts.readyToSchedule > 0
            ? `${counts.readyToSchedule} ready to schedule`
            : "Empty",
      badge: counts.readyToSchedule || undefined,
    },
    map: { status: pinned > 0 ? `${pinned} ${pinned === 1 ? "place" : "places"}` : "No places yet" },
  };
}
