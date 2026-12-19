"use client";

import { ChevronDown, ChevronUp, Clock, GripVertical, MapPin, Trash2 } from "lucide-react";
import type { DragEvent } from "react";
import { DestinationPhoto } from "@/components/destination/destination-photo";
import type { Destination } from "@/types/travel";

type ItineraryStopRowProps = {
  destination: Destination;
  daySpanLabel?: string;
  onRemove: () => void;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  currentDay: number;
  dayOptions: number[];
  onMoveToDay: (day: number) => void;
  onShowOnMap?: () => void;
  isFocused?: boolean;
  isHighlighted?: boolean;
  isDragging?: boolean;
  onDragStart?: (event: DragEvent<HTMLDivElement>) => void;
  onDragOver?: (event: DragEvent<HTMLDivElement>) => void;
  onDrop?: (event: DragEvent<HTMLDivElement>) => void;
  onDragEnd?: (event: DragEvent<HTMLDivElement>) => void;
};

const iconButton =
  "flex size-8 items-center justify-center rounded-full text-steel transition-colors hover:bg-navy-700 hover:text-pale disabled:cursor-not-allowed disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime";

export function ItineraryStopRow({
  destination,
  daySpanLabel,
  onRemove,
  canMoveUp,
  canMoveDown,
  onMoveUp,
  onMoveDown,
  currentDay,
  dayOptions,
  onMoveToDay,
  onShowOnMap,
  isFocused,
  isHighlighted,
  isDragging,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
}: ItineraryStopRowProps) {
  return (
    <div
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onDragEnd={onDragEnd}
      className={`flex flex-col gap-2 rounded-[14px] border p-3 transition-colors duration-500 ${
        isHighlighted
          ? "border-lime bg-lime/15"
          : isFocused
            ? "border-lime/70 bg-navy-700"
            : "border-line bg-navy-950/60"
      } ${isDragging ? "opacity-40" : ""}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-1.5">
          <GripVertical
            className="mt-0.5 size-4 shrink-0 cursor-grab text-muted"
            strokeWidth={2.25}
            aria-hidden="true"
          />
          <DestinationPhoto
            destinationId={destination.id}
            name={destination.name}
            className="size-12 shrink-0"
            sizes="48px"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate text-sm font-semibold text-pale">{destination.name}</p>
              {daySpanLabel && (
                <span className="rounded-full bg-blue/30 px-2 py-0.5 text-[10px] font-semibold text-blue-soft">
                  {daySpanLabel}
                </span>
              )}
            </div>
            <p className="mt-0.5 flex flex-wrap items-center gap-1 text-xs text-muted">
              {destination.location}
              <span aria-hidden="true">·</span>
              <Clock className="size-3" strokeWidth={2.25} />
              {destination.estimatedVisitDuration}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center">
          {onShowOnMap && (
            <button
              type="button"
              onClick={onShowOnMap}
              aria-label={`Show ${destination.name} on the map`}
              title="Show on map"
              className={`${iconButton} hover:text-lime`}
            >
              <MapPin className="size-4" strokeWidth={2} />
            </button>
          )}
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove ${destination.name} from the itinerary`}
            title="Remove from itinerary"
            className={`${iconButton} hover:text-danger`}
          >
            <Trash2 className="size-4" strokeWidth={2.25} />
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-line pt-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onMoveUp}
            disabled={!canMoveUp}
            aria-label={`Move ${destination.name} earlier on day ${currentDay}`}
            className={iconButton}
          >
            <ChevronUp className="size-4" strokeWidth={2.25} />
          </button>
          <button
            type="button"
            onClick={onMoveDown}
            disabled={!canMoveDown}
            aria-label={`Move ${destination.name} later on day ${currentDay}`}
            className={iconButton}
          >
            <ChevronDown className="size-4" strokeWidth={2.25} />
          </button>
        </div>

        <label className="flex items-center gap-1.5 text-xs text-muted">
          Day
          <select
            value={currentDay}
            onChange={(event) => onMoveToDay(Number(event.target.value))}
            aria-label={`Move ${destination.name} to a different day`}
            className="rounded-lg border border-line bg-navy-800 px-1.5 py-1 text-xs font-medium text-pale focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
          >
            {dayOptions.map((day) => (
              <option key={day} value={day}>
                {day}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}
