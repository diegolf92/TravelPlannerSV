"use client";

import { RefreshCw, Sparkles } from "lucide-react";
import { getInterestMatches } from "@/lib/discover-destinations";
import { useKaiStore } from "@/lib/store";
import { ModuleIntro } from "@/components/workspace/module-header";
import { useFocusOnMap, usePlanningState } from "@/components/workspace/use-planning";
import { PERSPECTIVE_COUNTS } from "@/lib/reviews/data/summary";
import { openLocalPerspectives } from "@/stores/perspective-actions";
import { refreshSuggestions } from "@/stores/planning-actions";
import { useTravelStore } from "@/stores/travel-store";
import type { Destination } from "@/types/travel";
import { SuggestionCard, type SuggestionTone } from "./suggestion-card";

const GENERAL_IDEA_PREFIXES = ["Not a direct match", "A varied starting point"];

/**
 * The SUGGESTIONS module: places chosen for the traveler's current request
 * that they haven't decided on yet. Each card says why it's there and where
 * it came from (AI planner, basic keyword matching, or a starter set).
 * Approving moves a place to the itinerary's "ready to schedule" tray;
 * passing hides it from future suggestions.
 */
export function SuggestionsPanel() {
  const approveDestination = useTravelStore((state) => state.approveDestination);
  const rejectDestination = useTravelStore((state) => state.rejectDestination);
  const hasSuggestedBefore = useTravelStore((state) => state.suggestedDestinations.length > 0);
  const interests = useTravelStore((state) => state.travelerContext.interests);
  const reasons = useTravelStore((state) => state.suggestionReasons);
  const source = useTravelStore((state) => state.suggestionSource);
  const activeSearch = useTravelStore((state) => state.activeSearch);
  const focusedDestinationId = useKaiStore((s) => s.focusedDestinationId);
  const showToast = useKaiStore((s) => s.showToast);
  const showOnMap = useFocusOnMap();

  const { pendingSuggestions, counts, hasContext } = usePlanningState();

  function reasonFor(destination: Destination): { reason: string; tone: SuggestionTone } {
    const stored = reasons[destination.id];
    if (stored) {
      const general = source === "starter" || GENERAL_IDEA_PREFIXES.some((p) => stored.startsWith(p));
      return { reason: stored, tone: general ? "general" : source === "ai" ? "ai" : "match" };
    }
    // Suggestions saved before reasons were stored: describe them from the interests.
    const matched = getInterestMatches(destination, interests).map((m) => m.interest);
    if (matched.length > 0) return { reason: `Matches your interest in ${matched.join(", ")}`, tone: "match" };
    return {
      reason: interests.length > 0 ? "Not a direct match for your interests — a general idea" : "",
      tone: "general",
    };
  }

  const description =
    source === "ai" && activeSearch?.summary
      ? `Chosen by Kai's AI planner for “${activeSearch.summary}”. Approve the ones you want in your plan.`
      : source === "basic"
        ? "Basic keyword matching (the AI planner isn't available). Approve the ones you want in your plan."
        : source === "starter"
          ? "A varied starting set — tell Kai what you're looking for and the list will change."
          : hasContext
            ? "Places for your trip. Approve the ones you want in your plan."
            : "Tell Kai what you enjoy for personalized picks — or start from a varied set.";

  const searchFoundNothing = source === "ai" && !hasSuggestedBefore && Boolean(activeSearch?.summary);

  return (
    <div className="flex flex-col gap-4">
      <ModuleIntro
        description={description}
        action={
          hasSuggestedBefore ? (
            <button
              type="button"
              onClick={() => refreshSuggestions()}
              className="inline-flex items-center gap-1.5 rounded-full border border-line h-9 px-3.5 text-xs font-semibold text-pale hover:bg-navy-700 active:scale-[0.97] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
            >
              <RefreshCw className="size-3.5 text-lime" strokeWidth={2.25} />
              Refresh
            </button>
          ) : null
        }
      />

      {pendingSuggestions.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-[20px] border border-dashed border-line bg-navy-800/50 px-6 py-8 text-center">
          <Sparkles className="size-6 text-lime" strokeWidth={2} />
          <p className="text-sm font-medium text-pale">
            {searchFoundNothing
              ? `Nothing in Kai's catalog matches “${activeSearch?.summary}”.`
              : hasSuggestedBefore
                ? "You've reviewed every current suggestion."
                : "No suggestions yet."}
          </p>
          <p className="max-w-sm text-xs leading-5 text-steel">
            {searchFoundNothing
              ? "Ask Kai for something else, or loosen the request (another area, a different kind of place)."
              : hasSuggestedBefore
                ? "Refresh for more places, or tell Kai more about your trip to change the list."
                : "They appear here as soon as you tell Kai about your trip in the chat."}
          </p>
          {!searchFoundNothing && (
            <button
              type="button"
              onClick={() => refreshSuggestions()}
              className="inline-flex items-center gap-1.5 rounded-full bg-blue h-10 px-4 text-sm font-semibold text-white hover:bg-blue-hover active:scale-[0.97] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
            >
              <Sparkles className="size-4" strokeWidth={2.25} />
              {hasSuggestedBefore ? "Refresh suggestions" : hasContext ? "Show suggestions" : "Show a starter set"}
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 @xl:grid-cols-2">
          {pendingSuggestions.map((destination) => {
            const { reason, tone } = reasonFor(destination);
            return (
              <SuggestionCard
                key={destination.id}
                destination={destination}
                reason={reason}
                tone={tone}
                isFocused={focusedDestinationId === destination.id}
                onApprove={() => {
                  approveDestination(destination);
                  showToast(`Approved ${destination.name} — it's ready to schedule`);
                }}
                onReject={() => rejectDestination(destination.id)}
                onShowOnMap={() => showOnMap(destination.id)}
                perspectiveCount={PERSPECTIVE_COUNTS[destination.id] ?? 0}
                onOpenPerspectives={() => void openLocalPerspectives(undefined, { destinationId: destination.id })}
              />
            );
          })}
        </div>
      )}

      {counts.passed > 0 && (
        <p className="text-xs text-muted">
          You&apos;ve passed on {counts.passed} {counts.passed === 1 ? "place" : "places"} — Kai
          won&apos;t suggest {counts.passed === 1 ? "it" : "them"} again.
        </p>
      )}
    </div>
  );
}
