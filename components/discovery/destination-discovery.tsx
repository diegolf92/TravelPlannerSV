"use client";

import { Compass, X } from "lucide-react";
import { discoverDestinations } from "@/lib/discover-destinations";
import { useTravelStore } from "@/stores/travel-store";
import { DestinationDiscoveryCard } from "./destination-discovery-card";

export function DestinationDiscovery() {
  const travelerContext = useTravelStore((state) => state.travelerContext);
  const suggestedDestinations = useTravelStore((state) => state.suggestedDestinations);
  const approvedDestinations = useTravelStore((state) => state.approvedDestinations);
  const rejectedDestinationIds = useTravelStore((state) => state.rejectedDestinationIds);
  const setSuggestedDestinations = useTravelStore((state) => state.setSuggestedDestinations);
  const approveDestination = useTravelStore((state) => state.approveDestination);
  const rejectDestination = useTravelStore((state) => state.rejectDestination);
  const removeApprovedDestination = useTravelStore((state) => state.removeApprovedDestination);

  const hasSuggestions = suggestedDestinations.length > 0;

  function handleDiscover() {
    const excludeIds = [
      ...rejectedDestinationIds,
      ...approvedDestinations.map((destination) => destination.id),
    ];
    setSuggestedDestinations(discoverDestinations(travelerContext, excludeIds));
  }

  const visibleSuggestions = suggestedDestinations.filter(
    (destination) => !rejectedDestinationIds.includes(destination.id),
  );

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-navy">Discover destinations</h2>
          <p className="text-sm text-navy/50">
            Matched to what you&apos;ve told KAI so far — approve the ones you like.
          </p>
        </div>
        <button
          type="button"
          onClick={handleDiscover}
          className="flex items-center gap-2 rounded-xl bg-electric px-4 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
        >
          <Compass className="h-4 w-4" strokeWidth={2.25} />
          {hasSuggestions ? "Refresh suggestions" : "Discover destinations"}
        </button>
      </div>

      {approvedDestinations.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-lime/60 bg-lime/10 p-3">
          <span className="text-xs font-semibold text-navy/70">Your shortlist:</span>
          {approvedDestinations.map((destination) => (
            <span
              key={destination.id}
              className="flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-xs font-medium text-navy"
            >
              {destination.name}
              <button
                type="button"
                onClick={() => removeApprovedDestination(destination.id)}
                aria-label={`Remove ${destination.name} from shortlist`}
                className="text-navy/40 hover:text-navy"
              >
                <X className="h-3 w-3" strokeWidth={2.5} />
              </button>
            </span>
          ))}
        </div>
      )}

      {!hasSuggestions ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-navy/15 bg-white px-6 py-10 text-center">
          <Compass className="h-6 w-6 text-electric" strokeWidth={2} />
          <p className="text-sm font-medium text-navy">
            Click &quot;Discover destinations&quot; to get matched suggestions.
          </p>
          <p className="max-w-sm text-xs text-navy/50">
            Tell KAI about your interests, budget, or trip length in the chat above for more
            personalized results — or just discover a starter set now.
          </p>
        </div>
      ) : visibleSuggestions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-navy/15 bg-white px-6 py-10 text-center text-sm text-navy/50">
          You&apos;ve passed on all current suggestions. Try refreshing for more.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleSuggestions.map((destination) => (
            <DestinationDiscoveryCard
              key={destination.id}
              destination={destination}
              isApproved={approvedDestinations.some((d) => d.id === destination.id)}
              onApprove={() => approveDestination(destination)}
              onReject={() => rejectDestination(destination.id)}
              onRemoveApproval={() => removeApprovedDestination(destination.id)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
