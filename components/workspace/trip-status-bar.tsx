"use client";

import { useState } from "react";
import { ArrowRight, Ban, Calendar, Clock, PlaneLanding, RotateCcw, Search, Sparkles, Wallet } from "lucide-react";
import { useKaiStore } from "@/lib/store";
import { addToItinerary, buildItinerary, refreshSuggestions } from "@/stores/planning-actions";
import { useTravelStore } from "@/stores/travel-store";
import type { TravelerContext } from "@/types/travel";
import { useModuleNavigation, usePlanningState } from "./use-planning";

type ContextChip = { key: string; icon: React.ReactNode; label: string };

function contextChips(context: TravelerContext, searchSummary: string | undefined): ContextChip[] {
  const iconClass = "size-3.5 text-lime shrink-0";
  const chips: ContextChip[] = [];
  if (searchSummary) {
    chips.push({
      key: "search",
      icon: <Search className={iconClass} strokeWidth={2.25} />,
      label: searchSummary,
    });
  }
  if (context.durationDays > 0) {
    chips.push({
      key: "length",
      icon: <Clock className={iconClass} strokeWidth={2.25} />,
      label: `${context.durationDays} ${context.durationDays === 1 ? "day" : "days"}`,
    });
  }
  if (context.startingLocation) {
    chips.push({
      key: "origin",
      icon: <PlaneLanding className={iconClass} strokeWidth={2.25} />,
      label: `From ${context.startingLocation}`,
    });
  }
  if (context.travelDates) {
    chips.push({
      key: "dates",
      icon: <Calendar className={iconClass} strokeWidth={2.25} />,
      label: `${context.travelDates.startDate} – ${context.travelDates.endDate}`,
    });
  }
  if (context.budget) {
    chips.push({
      key: "budget",
      icon: <Wallet className={iconClass} strokeWidth={2.25} />,
      label:
        context.budget.currency === "USD"
          ? `~$${context.budget.amount}`
          : `~${context.budget.amount} ${context.budget.currency}`,
    });
  }
  if (context.interests.length > 0) {
    chips.push({
      key: "interests",
      icon: <Sparkles className={iconClass} strokeWidth={2.25} />,
      label: context.interests.join(", "),
    });
  }
  if (context.avoidInterests && context.avoidInterests.length > 0) {
    chips.push({
      key: "avoid",
      icon: <Ban className={iconClass} strokeWidth={2.25} />,
      label: `No ${context.avoidInterests.join(", ")}`,
    });
  }
  return chips;
}

/**
 * Always-visible summary of the plan: what Kai knows about the trip and the
 * single most useful next step, which it can perform directly.
 */
export function TripStatusBar() {
  const travelerContext = useTravelStore((s) => s.travelerContext);
  const hasSession = useTravelStore(
    (s) =>
      s.conversationMessages.length > 0 ||
      s.suggestedDestinations.length > 0 ||
      s.approvedDestinations.length > 0,
  );
  const clearSession = useTravelStore((s) => s.clearSession);
  const showToast = useKaiStore((s) => s.showToast);
  const goToModule = useModuleNavigation();
  const { nextAction, readyToSchedule } = usePlanningState();
  const [confirmingReset, setConfirmingReset] = useState(false);

  const searchSummary = useTravelStore((s) => s.activeSearch?.summary);
  const chips = contextChips(travelerContext, searchSummary);

  function runNextAction() {
    switch (nextAction.kind) {
      case "discover":
        refreshSuggestions();
        break;
      case "build":
        buildItinerary();
        break;
      case "add-unplanned": {
        readyToSchedule.forEach((destination) => addToItinerary(destination));
        showToast(
          `Added ${readyToSchedule.length} ${
            readyToSchedule.length === 1 ? "place" : "places"
          } to your itinerary`,
        );
        break;
      }
      default:
        break;
    }
    goToModule(nextAction.module, { focusInput: nextAction.kind === "tell-kai" });
  }

  const resetControl = !hasSession ? null : confirmingReset ? (
    <span className="inline-flex shrink-0 items-center gap-2 text-xs">
      <span className="text-steel">Clear this plan?</span>
      <button
        type="button"
        onClick={() => {
          clearSession();
          setConfirmingReset(false);
          goToModule("chat");
        }}
        className="font-semibold text-danger hover:underline rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
      >
        Clear
      </button>
      <button
        type="button"
        onClick={() => setConfirmingReset(false)}
        className="font-semibold text-pale hover:underline rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
      >
        Keep
      </button>
    </span>
  ) : (
    <button
      type="button"
      onClick={() => setConfirmingReset(true)}
      className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-muted hover:text-pale rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
    >
      <RotateCcw className="size-3" strokeWidth={2.25} />
      Start over
    </button>
  );

  return (
    <div className="flex flex-col gap-2 p-2.5 sm:p-3 lg:flex-row lg:items-center lg:justify-between lg:gap-5 lg:pl-4">
      <div className="flex min-w-0 flex-col gap-1.5">
        {/* Desktop: labelled header row. Small screens drop the label to save map space. */}
        <div className="hidden lg:flex items-center gap-3">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
            Your trip to El Salvador
          </span>
          {resetControl}
        </div>

        <div className="flex min-w-0 items-center gap-2">
          {chips.length > 0 ? (
            <ul
              className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto kai-no-scrollbar lg:flex-wrap lg:overflow-visible"
              aria-label="What Kai knows about your trip"
            >
              {chips.map((chip) => (
                <li
                  key={chip.key}
                  className="inline-flex max-w-full shrink-0 items-center gap-1.5 rounded-full bg-navy-800 border border-line px-3 h-8 text-[13px] font-medium text-pale whitespace-nowrap lg:shrink"
                >
                  {chip.icon}
                  <span className="truncate">{chip.label}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="min-w-0 flex-1 text-[13px] text-steel">
              Nothing shared yet — Kai fills this in as you chat.
            </p>
          )}
          <span className="lg:hidden">{resetControl}</span>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 rounded-[16px] bg-navy-800 border border-line py-1.5 pl-3.5 pr-1.5 lg:max-w-md lg:shrink-0">
        <div className="min-w-0">
          <p className="truncate lg:whitespace-normal text-[11px] font-semibold uppercase tracking-[0.08em] text-lime">
            Next · {nextAction.title}
          </p>
          <p className="hidden min-[420px]:block text-xs leading-5 text-steel">{nextAction.detail}</p>
        </div>
        <button
          type="button"
          onClick={runNextAction}
          className="inline-flex items-center gap-1.5 rounded-full bg-lime h-10 px-4 text-sm font-semibold text-navy whitespace-nowrap shrink-0 hover:bg-lime-hover active:scale-[0.97] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
        >
          {nextAction.cta}
          <ArrowRight className="size-4" strokeWidth={2.25} />
        </button>
      </div>
    </div>
  );
}
