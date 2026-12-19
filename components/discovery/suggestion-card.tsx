"use client";

import { Check, ChevronDown, Clock, Info, MapPin, MessageSquareQuote, Sparkles, Wallet, X } from "lucide-react";
import { useState } from "react";
import { DestinationPhoto } from "@/components/destination/destination-photo";
import type { Destination } from "@/types/travel";

export function formatCategoryLabel(value: string): string {
  return value
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function formatCostRange(cost: Destination["estimatedCost"]): string | undefined {
  if (!cost) return undefined;
  const symbol = cost.currency === "USD" ? "$" : "";
  const suffix = cost.currency === "USD" ? "" : ` ${cost.currency}`;
  return `${symbol}${cost.minAmount}–${symbol}${cost.maxAmount}${suffix} approx.`;
}

/**
 * How the reason line reads: "ai" = chosen by the AI planner, "match" = a
 * keyword match, "general" = shown as a general idea, not a match.
 */
export type SuggestionTone = "ai" | "match" | "general";

type SuggestionCardProps = {
  destination: Destination;
  /** Why this place is suggested (empty to show nothing). */
  reason: string;
  tone: SuggestionTone;
  isFocused: boolean;
  onApprove: () => void;
  onReject: () => void;
  onShowOnMap: () => void;
  /** Local Perspectives about this place (synthetic personas), if any. */
  perspectiveCount?: number;
  onOpenPerspectives?: () => void;
};

/** One undecided suggestion: explore it, then approve or pass. */
export function SuggestionCard({
  destination,
  reason,
  tone,
  isFocused,
  onApprove,
  onReject,
  onShowOnMap,
  perspectiveCount = 0,
  onOpenPerspectives,
}: SuggestionCardProps) {
  const [showDetails, setShowDetails] = useState(false);
  const costLabel = formatCostRange(destination.estimatedCost);
  const hasMapPoint = destination.latitude !== undefined && destination.longitude !== undefined;

  return (
    <article
      className={`flex flex-col gap-3 rounded-[20px] border bg-navy-800 p-4 transition-colors duration-150 ${
        isFocused ? "border-lime/70 ring-2 ring-lime/20" : "border-line"
      }`}
    >
      <DestinationPhoto destinationId={destination.id} name={destination.name} className="h-36 w-full" showCredit />

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-display text-[17px] leading-6 font-semibold text-pale">
            {destination.name}
          </h3>
          <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-muted">
            <MapPin className="size-3.5 shrink-0" strokeWidth={2.25} />
            {destination.location}
          </p>
          {destination.provenance === "discovered" && destination.source ? (
            <p className="mt-1 text-[11px] leading-4 text-muted">
              Discovered · verified via{" "}
              <a
                href={destination.source.url}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-blue-soft hover:underline"
              >
                {destination.source.provider === "wikidata" ? "Wikidata" : "OpenStreetMap"}
              </a>{" "}
              (checked {destination.source.checkedAt})
            </p>
          ) : (
            <p className="mt-1 text-[11px] leading-4 text-muted">Curated by Kai</p>
          )}
        </div>
        {hasMapPoint && (
          <button
            type="button"
            onClick={onShowOnMap}
            aria-label={`Show ${destination.name} on the map`}
            title="Show on map"
            className="size-9 -mr-1.5 -mt-1 rounded-full grid place-items-center text-steel hover:bg-navy-700 hover:text-lime shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
          >
            <MapPin className="size-4" strokeWidth={2} />
          </button>
        )}
      </div>

      {reason &&
        (tone === "general" ? (
          <p className="text-xs italic text-muted">{reason}</p>
        ) : (
          <p className="flex items-start gap-1.5 text-xs font-semibold leading-5 text-lime">
            {tone === "ai" ? (
              <Sparkles className="mt-0.5 size-3.5 shrink-0" strokeWidth={2.25} aria-label="AI planner" />
            ) : (
              <Check className="mt-0.5 size-3.5 shrink-0" strokeWidth={2.5} />
            )}
            <span>{reason}</span>
          </p>
        ))}

      <div className="flex flex-wrap gap-1.5">
        {destination.categories.map((category) => (
          <span
            key={category}
            className="rounded-full bg-navy-700 border border-line px-2 py-0.5 text-[11px] font-medium text-steel"
          >
            {formatCategoryLabel(category)}
          </span>
        ))}
      </div>

      <p className="text-[13px] leading-5 text-steel">{destination.description}</p>

      {perspectiveCount > 0 && (
        <p className="flex items-start gap-1.5 text-[11px] leading-4 text-muted">
          <MessageSquareQuote className="mt-px size-3.5 shrink-0 text-lime/80" strokeWidth={2.25} aria-hidden="true" />
          <span>
            Mentioned in {perspectiveCount} synthetic persona {perspectiveCount === 1 ? "narrative" : "narratives"} (AI-generated,
            not reviews){" "}
            {onOpenPerspectives && (
              <button
                type="button"
                onClick={onOpenPerspectives}
                className="font-semibold text-blue-soft hover:underline rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
              >
                · Local Perspectives
              </button>
            )}
          </span>
        </p>
      )}

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-muted">
        <span className="flex items-center gap-1.5">
          <Clock className="size-3.5" strokeWidth={2.25} />
          {destination.estimatedVisitDuration}
        </span>
        {costLabel && (
          <span className="flex items-center gap-1.5">
            <Wallet className="size-3.5" strokeWidth={2.25} />
            {costLabel}
          </span>
        )}
      </div>

      {destination.practicalConsiderations && destination.practicalConsiderations.length > 0 && (
        <div>
          <button
            type="button"
            onClick={() => setShowDetails((open) => !open)}
            aria-expanded={showDetails}
            className="flex items-center gap-1 text-xs font-semibold text-blue-soft rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
          >
            <Info className="size-3.5" strokeWidth={2.25} />
            {showDetails ? "Hide local notes" : "Local notes"}
            <ChevronDown
              className={`size-3.5 transition-transform ${showDetails ? "rotate-180" : ""}`}
              strokeWidth={2.25}
            />
          </button>

          {showDetails && (
            <ul className="mt-2 list-disc space-y-1 pl-4 text-xs leading-5 text-steel marker:text-lime">
              {destination.practicalConsiderations.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="mt-auto flex gap-2 pt-1">
        <button
          type="button"
          onClick={onApprove}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-lime h-10 px-4 text-sm font-semibold text-navy hover:bg-lime-hover active:scale-[0.97] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
        >
          <Check className="size-4" strokeWidth={2.5} />
          Approve
        </button>
        <button
          type="button"
          onClick={onReject}
          aria-label={`Pass on ${destination.name}`}
          className="flex items-center justify-center gap-1.5 rounded-full border border-line h-10 px-4 text-sm font-medium text-steel hover:border-danger/60 hover:text-danger active:scale-[0.97] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
        >
          <X className="size-4" strokeWidth={2.25} />
          Pass
        </button>
      </div>
    </article>
  );
}
