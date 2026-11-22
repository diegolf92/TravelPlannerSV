"use client";

import { CalendarCheck, CalendarPlus, Check, ExternalLink, MapPin, Shuffle, UsersRound, X } from "lucide-react";
import type { PlanStatus } from "@/lib/reviews/plan";
import { datasetRowUrl, type Perspective } from "@/lib/reviews/types";
import type { Destination } from "@/types/travel";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime";

const AREA_LABEL: Record<string, string> = { urbano: "urban area", rural: "rural area" };

export const SYNTHETIC_DISCLOSURE =
  "Perspective from a synthetic persona generated using NVIDIA Nemotron Personas El Salvador. This is AI-generated content, not a real person's review or lived experience.";

type PerspectiveCardProps = {
  perspective: Perspective;
  /** The verified KAI place the excerpt mentions. */
  place: Destination;
  status: PlanStatus;
  isFocused: boolean;
  onShowOnMap: () => void;
  onAdd: () => void;
  onNext: () => void;
  onDismiss: () => void;
};

/** The verified place, then the persona's exact words about it, then what to do with it. */
export function PerspectiveCard({
  perspective,
  place,
  status,
  isFocused,
  onShowOnMap,
  onAdd,
  onNext,
  onDismiss,
}: PerspectiveCardProps) {
  const { excerpt, mentionStart, mentionEnd, persona } = perspective;
  const hasMapPoint = place.latitude !== undefined && place.longitude !== undefined;
  const where = [place.location, place.department && !place.location.includes(place.department) ? place.department : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <article
      aria-labelledby={`perspective-${perspective.id}`}
      className={`flex flex-col gap-3.5 rounded-[20px] border bg-navy-800 p-4 transition-colors duration-150 ${
        isFocused ? "border-lime/70 ring-2 ring-lime/20" : "border-line"
      }`}
    >
      <header className="min-w-0">
        <h3 id={`perspective-${perspective.id}`} className="font-display text-[17px] leading-6 font-semibold text-pale">
          {place.name}
        </h3>
        <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-muted">
          <MapPin className="size-3.5 shrink-0" strokeWidth={2.25} />
          {where}
        </p>
        <p className="mt-1 text-[11px] leading-4 text-muted">
          {place.provenance === "discovered" && place.source ? (
            <>
              Verified place ·{" "}
              <a href={place.source.url} target="_blank" rel="noreferrer" className="font-semibold text-blue-soft hover:underline">
                {place.source.provider === "wikidata" ? "Wikidata" : "OpenStreetMap"}
              </a>
            </>
          ) : (
            "Verified place · curated by Kai"
          )}
        </p>
      </header>

      <figure className="flex flex-col gap-2.5">
        <blockquote
          lang="es"
          cite={datasetRowUrl(perspective.rowIndex)}
          className="relative rounded-[14px] border-l-[3px] border-lime bg-navy-950/60 py-2.5 pl-3.5 pr-3 text-[14px] leading-6 text-pale"
        >
          <span aria-hidden="true">“</span>
          {perspective.truncatedStart && "… "}
          {excerpt.slice(0, mentionStart)}
          <mark className="rounded-[4px] bg-lime/15 px-0.5 text-lime">{excerpt.slice(mentionStart, mentionEnd)}</mark>
          {excerpt.slice(mentionEnd)}
          {perspective.truncatedEnd && " …"}
          <span aria-hidden="true">”</span>
        </blockquote>
        <figcaption className="flex items-start gap-2 text-xs leading-5 text-steel">
          <UsersRound className="mt-0.5 size-3.5 shrink-0 text-lime" strokeWidth={2.25} aria-hidden="true" />
          <span className="min-w-0">
            <span className="font-semibold text-pale">Synthetic persona</span> · {persona.age} years ·{" "}
            {persona.municipality}, {persona.department}
            {AREA_LABEL[persona.area] ? ` · ${AREA_LABEL[persona.area]}` : ""}
            <span className="block truncate text-muted" title={persona.occupation}>
              Occupation (census class): {persona.occupation}
            </span>
          </span>
        </figcaption>
      </figure>

      <p className="rounded-[12px] border border-line bg-navy/60 px-3 py-2 text-[11px] leading-4 text-muted">
        {SYNTHETIC_DISCLOSURE} Quoted in the original Spanish.{" "}
        <a
          href={datasetRowUrl(perspective.rowIndex)}
          target="_blank"
          rel="noreferrer"
          className={`inline-flex items-center gap-0.5 font-semibold text-blue-soft hover:underline rounded-sm ${focusRing}`}
        >
          Dataset row #{perspective.rowIndex}
          <ExternalLink className="size-3" strokeWidth={2.25} aria-hidden="true" />
          <span className="sr-only">(opens Hugging Face)</span>
        </a>
      </p>

      <div className="flex flex-wrap gap-2">
        {status === "none" ? (
          <button
            type="button"
            onClick={onAdd}
            className={`flex flex-1 basis-40 items-center justify-center gap-1.5 rounded-full bg-lime h-10 px-4 text-sm font-semibold text-navy hover:bg-lime-hover active:scale-[0.97] transition-all duration-150 ${focusRing}`}
          >
            <CalendarPlus className="size-4" strokeWidth={2.25} />
            Add to itinerary
          </button>
        ) : (
          <p
            role="status"
            className="flex flex-1 basis-40 items-center justify-center gap-1.5 rounded-full border border-lime/40 h-10 px-4 text-sm font-semibold text-lime"
          >
            {status === "planned" ? (
              <CalendarCheck className="size-4" strokeWidth={2.25} />
            ) : (
              <Check className="size-4" strokeWidth={2.5} />
            )}
            {status === "planned" ? "In your itinerary" : "Ready to schedule"}
          </p>
        )}
        {hasMapPoint && (
          <button
            type="button"
            onClick={onShowOnMap}
            className={`flex items-center justify-center gap-1.5 rounded-full border border-line h-10 px-4 text-sm font-medium text-pale hover:bg-navy-700 active:scale-[0.97] transition-all duration-150 ${focusRing}`}
          >
            <MapPin className="size-4 text-lime" strokeWidth={2.25} />
            View on map
          </button>
        )}
      </div>

      <div className="flex gap-2 border-t border-line pt-3">
        <button
          type="button"
          onClick={onNext}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-full bg-blue h-10 px-4 text-sm font-semibold text-white hover:bg-blue-hover active:scale-[0.97] transition-all duration-150 ${focusRing}`}
        >
          <Shuffle className="size-4" strokeWidth={2.25} />
          Another perspective
        </button>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Not for me — don't show this perspective again"
          title="Not for me — don't show this again"
          className={`flex items-center justify-center gap-1.5 rounded-full border border-line h-10 px-3.5 text-sm font-medium text-steel hover:border-danger/60 hover:text-danger active:scale-[0.97] transition-all duration-150 ${focusRing}`}
        >
          <X className="size-4" strokeWidth={2.25} />
          <span className="max-[380px]:sr-only">Not for me</span>
        </button>
      </div>
    </article>
  );
}
