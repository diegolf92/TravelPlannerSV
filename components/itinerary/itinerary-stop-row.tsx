"use client";

import { ChevronDown, ChevronUp, Clock, GripVertical, MapPin, Trash2 } from "lucide-react";
import type { DragEvent } from "react";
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
  isHighlighted?: boolean;
  isDragging?: boolean;
  onDragStart?: (event: DragEvent<HTMLDivElement>) => void;
  onDragOver?: (event: DragEvent<HTMLDivElement>) => void;
  onDrop?: (event: DragEvent<HTMLDivElement>) => void;
  onDragEnd?: (event: DragEvent<HTMLDivElement>) => void;
};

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
      className={`flex flex-col gap-2 rounded-xl border p-3 transition-colors duration-500 ${
        isHighlighted ? "border-lime bg-lime/15" : "border-navy/10 bg-pale/60"
      } ${isDragging ? "opacity-40" : ""}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-1.5">
          <GripVertical
            className="mt-0.5 h-4 w-4 shrink-0 cursor-grab text-navy/30"
            strokeWidth={2.25}
            aria-hidden="true"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate text-sm font-semibold text-navy">{destination.name}</p>
              {daySpanLabel && (
                <span className="rounded-full bg-electric/10 px-2 py-0.5 text-[10px] font-semibold text-electric">
                  {daySpanLabel}
                </span>
              )}
            </div>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-navy/50">
              <MapPin className="h-3 w-3" strokeWidth={2.25} />
              {destination.location}
              <span className="mx-1">·</span>
              <Clock className="h-3 w-3" strokeWidth={2.25} />
              {destination.estimatedVisitDuration}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${destination.name} from the itinerary`}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-navy/40 transition-colors hover:bg-white hover:text-red-500"
        >
          <Trash2 className="h-4 w-4" strokeWidth={2.25} />
        </button>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-navy/10 pt-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onMoveUp}
            disabled={!canMoveUp}
            aria-label={`Move ${destination.name} earlier on day ${currentDay}`}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-navy/50 transition-colors hover:bg-white hover:text-navy disabled:cursor-not-allowed disabled:opacity-30"
          >
            <ChevronUp className="h-4 w-4" strokeWidth={2.25} />
          </button>
          <button
            type="button"
            onClick={onMoveDown}
            disabled={!canMoveDown}
            aria-label={`Move ${destination.name} later on day ${currentDay}`}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-navy/50 transition-colors hover:bg-white hover:text-navy disabled:cursor-not-allowed disabled:opacity-30"
          >
            <ChevronDown className="h-4 w-4" strokeWidth={2.25} />
          </button>
        </div>

        <label className="flex items-center gap-1.5 text-xs text-navy/50">
          Day
          <select
            value={currentDay}
            onChange={(event) => onMoveToDay(Number(event.target.value))}
            aria-label={`Move ${destination.name} to a different day`}
            className="rounded-lg border border-navy/15 bg-white px-1.5 py-1 text-xs font-medium text-navy"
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
