"use client";

import { Check, ChevronDown, Clock, Heart, Info, MapPin, RotateCcw, Wallet, X } from "lucide-react";
import { useState } from "react";
import type { Destination } from "@/types/travel";

function formatLabel(value: string): string {
  return value
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function formatCostRange(cost: Destination["estimatedCost"]): string | undefined {
  if (!cost) return undefined;
  const symbol = cost.currency === "USD" ? "$" : "";
  const suffix = cost.currency === "USD" ? "" : ` ${cost.currency}`;
  return `${symbol}${cost.minAmount}–${symbol}${cost.maxAmount}${suffix} approx.`;
}

type DestinationDiscoveryCardProps = {
  destination: Destination;
  isApproved: boolean;
  onApprove: () => void;
  onReject: () => void;
  onRemoveApproval: () => void;
};

export function DestinationDiscoveryCard({
  destination,
  isApproved,
  onApprove,
  onReject,
  onRemoveApproval,
}: DestinationDiscoveryCardProps) {
  const [showDetails, setShowDetails] = useState(false);

  const costLabel = formatCostRange(destination.estimatedCost);

  return (
    <article
      className={`flex flex-col gap-3 rounded-2xl border bg-white p-4 transition-colors ${
        isApproved ? "border-lime bg-lime/5" : "border-navy/10"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-navy">{destination.name}</h3>
          <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-navy/50">
            <MapPin className="h-3.5 w-3.5" strokeWidth={2.25} />
            {destination.location}
          </p>
        </div>
        {isApproved && (
          <span className="flex items-center gap-1 rounded-full bg-lime/30 px-2 py-1 text-[11px] font-semibold text-navy">
            <Check className="h-3 w-3" strokeWidth={2.5} />
            Approved
          </span>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {destination.categories.map((category) => (
          <span
            key={category}
            className="rounded-full bg-pale px-2 py-0.5 text-[11px] font-medium text-electric"
          >
            {formatLabel(category)}
          </span>
        ))}
      </div>

      <p className="text-sm leading-relaxed text-navy/60">{destination.description}</p>

      <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-navy/50">
        <span className="flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5" strokeWidth={2.25} />
          {destination.estimatedVisitDuration}
        </span>
        {costLabel && (
          <span className="flex items-center gap-1.5">
            <Wallet className="h-3.5 w-3.5" strokeWidth={2.25} />
            {costLabel}
          </span>
        )}
      </div>

      {destination.practicalConsiderations && destination.practicalConsiderations.length > 0 && (
        <div>
          <button
            type="button"
            onClick={() => setShowDetails((value) => !value)}
            className="flex items-center gap-1 text-xs font-semibold text-electric"
          >
            <Info className="h-3.5 w-3.5" strokeWidth={2.25} />
            {showDetails ? "Hide details" : "View details"}
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${showDetails ? "rotate-180" : ""}`}
              strokeWidth={2.25}
            />
          </button>

          {showDetails && (
            <ul className="mt-2 list-disc space-y-1 pl-4 text-xs leading-relaxed text-navy/60">
              {destination.practicalConsiderations.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="mt-1 flex gap-2">
        {isApproved ? (
          <button
            type="button"
            onClick={onRemoveApproval}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-navy/10 px-3 py-2 text-sm font-medium text-navy/70 transition-colors hover:border-navy/20 hover:text-navy"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={2.25} />
            Undo
          </button>
        ) : (
          <button
            type="button"
            onClick={onApprove}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-electric px-3 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
          >
            <Heart className="h-4 w-4" strokeWidth={2.25} />
            Approve
          </button>
        )}
        <button
          type="button"
          onClick={onReject}
          aria-label={`Not interested in ${destination.name}`}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-navy/10 text-navy/50 transition-colors hover:border-red-200 hover:text-red-500"
        >
          <X className="h-4 w-4" strokeWidth={2.25} />
        </button>
      </div>
    </article>
  );
}
