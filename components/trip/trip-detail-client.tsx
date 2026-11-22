"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Calendar, Clock, Info, MapPin, Route } from "lucide-react";
import type { Trip } from "@/lib/trips";
import { DESTINATIONS } from "@/lib/destinations";
import { TripMapLazy, type TripMapStop } from "@/components/map/trip-map-lazy";
import { useKaiStore } from "@/lib/store";

type TripDetailClientProps = {
  trip: Trip;
  /**
   * Read-only demo mode: no "Save trip", no fixed dates, links that exist,
   * and times framed as suggestions rather than a confirmed schedule.
   */
  isSample?: boolean;
};

export function TripDetailClient({ trip, isSample = false }: TripDetailClientProps) {
  const showToast = useKaiStore((s) => s.showToast);
  const [activeDayIndex, setActiveDayIndex] = useState(0);
  const currentDay = trip.days[activeDayIndex] ?? trip.days[0];
  const [selectedStopId, setSelectedStopId] = useState<string>(
    currentDay?.stops[0]?.id ?? ""
  );

  const handleDayChange = (index: number) => {
    setActiveDayIndex(index);
    const nextDay = trip.days[index];
    if (nextDay?.stops[0]) {
      setSelectedStopId(nextDay.stops[0].id);
    }
  };

  const mapStops: TripMapStop[] = (currentDay?.stops ?? []).map((stop, idx) => ({
    id: stop.id,
    order: idx + 1,
    title: stop.title,
    time: stop.time,
    coordinates: stop.coordinates,
  }));

  const dayProgress =
    trip.daysCount > 1
      ? Math.round(((activeDayIndex + 1) / trip.daysCount) * 100)
      : trip.progress;

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-10 py-6 sm:py-8 lg:py-10 flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <Link
          href={isSample ? "/" : "/trips"}
          className="inline-flex items-center gap-2 text-xs font-semibold text-steel hover:text-pale w-fit rounded-full py-1 px-2 -ml-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
        >
          <ArrowLeft className="size-4 text-lime" strokeWidth={2} />
          <span>{isSample ? "Back to home" : "Back to My Trips"}</span>
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-lime">
              DAY {currentDay?.day ?? 1} OF {trip.daysCount} ·{" "}
              {isSample ? "SAMPLE ITINERARY" : "ITINERARY"}
            </span>
            <h1 className="font-display text-[30px] leading-[36px] sm:text-[36px] sm:leading-[42px] font-semibold text-pale">
              {trip.title}
            </h1>
            <div className="flex flex-wrap items-center gap-3 text-[13px] text-steel">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="size-3.5 text-lime" strokeWidth={2} />
                <span>{isSample ? "Any dates" : trip.dates}</span>
              </span>
              <span className="text-muted">·</span>
              <span>{trip.daysCount} days</span>
              <span className="text-muted">·</span>
              <span>{trip.stopsCount} local stops</span>
            </div>
          </div>

          {isSample ? (
            <Link
              href="/plan"
              className="inline-flex items-center justify-center rounded-full bg-lime text-navy font-semibold text-sm px-5 h-11 shrink-0 hover:bg-lime-hover active:scale-[0.97] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
            >
              Plan your own trip
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => showToast(`Saved "${trip.title}" to your trips`)}
              className="inline-flex items-center justify-center rounded-full bg-lime text-navy font-semibold text-sm px-5 h-11 shrink-0 hover:bg-lime-hover active:scale-[0.97] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
            >
              Save trip
            </button>
          )}
        </div>

        {isSample && (
          <div className="rounded-[16px] bg-navy-800/70 border border-line px-4 py-3 flex items-start gap-2.5">
            <Info className="size-4 text-lime shrink-0 mt-0.5" strokeWidth={2} />
            <p className="text-xs leading-5 text-steel">
              This is a sample to show how Kai plans a trip. Times are suggested starting points and
              travel times are rough estimates, not schedules. It includes no reservations or live
              availability, and viewing it doesn&apos;t change your own plan.
            </p>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div
            role="tablist"
            aria-label="Select itinerary day"
            className="flex items-center gap-2 overflow-x-auto pb-1"
          >
            {trip.days.map((dayItem, idx) => {
              const active = idx === activeDayIndex;
              return (
                <button
                  key={dayItem.day}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleDayChange(idx)}
                  className={`rounded-full h-9 px-4 text-[13px] font-semibold whitespace-nowrap shrink-0 transition-all duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime ${
                    active
                      ? "bg-lime text-navy"
                      : "bg-navy-800 border border-line text-steel hover:bg-navy-700 hover:text-pale"
                  }`}
                >
                  {dayItem.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 min-w-[180px]">
            <div className="flex-1 h-1.5 rounded-full bg-navy-700 overflow-hidden">
              <div
                className="h-full rounded-full bg-lime transition-all duration-200"
                style={{ width: `${dayProgress}%` }}
              />
            </div>
            <span className="text-xs font-medium text-muted shrink-0">
              {dayProgress}%
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 flex flex-col gap-3">
          {currentDay && (
            <div className="rounded-[16px] bg-navy-800/70 border border-line px-4 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                {currentDay.label} focus
              </p>
              <p className="font-display text-base font-semibold text-pale">
                {currentDay.summary}
              </p>
            </div>
          )}

          <ol aria-label="Itinerary stops" className="flex flex-col">
            {(currentDay?.stops ?? []).map((stop, idx) => {
              const isSelected = stop.id === selectedStopId;
              const isLast = idx === (currentDay?.stops.length ?? 1) - 1;

              return (
                <li key={stop.id} className="relative flex gap-3.5 pb-4">
                  {!isLast && (
                    <span
                      aria-hidden="true"
                      className="absolute left-[5px] top-4 bottom-0 w-[2px] bg-line"
                    />
                  )}

                  <span
                    aria-hidden="true"
                    className={`relative z-10 mt-4 size-3 rounded-full shrink-0 transition-colors ${
                      isSelected
                        ? "bg-lime ring-4 ring-lime/20"
                        : "bg-navy border-2 border-steel"
                    }`}
                  />

                  <div
                    onClick={() => setSelectedStopId(stop.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedStopId(stop.id);
                      }
                    }}
                    className={`flex-1 rounded-[20px] border p-4 flex flex-col gap-2 cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime ${
                      isSelected
                        ? "bg-navy-700 border-lime/60"
                        : "bg-navy-800 border-line hover:bg-navy-700/70"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-medium text-muted">
                      <span className="inline-flex items-center gap-1.5 text-lime font-semibold">
                        <Clock className="size-3.5" strokeWidth={2.25} />
                        <span>{stop.time}</span>
                      </span>
                      <span>{stop.duration}</span>
                    </div>

                    <h2 className="font-display text-[17px] leading-6 font-semibold text-pale">
                      {stop.title}
                    </h2>

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      {isSample ? (
                        // No /destinations route exists yet, so the sample names the place instead of linking to a 404.
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-soft">
                          <MapPin className="size-3.5" strokeWidth={2} />
                          <span>
                            {DESTINATIONS.find((d) => d.id === stop.destinationId)?.name ??
                              stop.destinationId}
                          </span>
                        </span>
                      ) : (
                        <Link
                          href={`/destinations/${stop.destinationId}`}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-soft hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime rounded-sm"
                        >
                          <MapPin className="size-3.5" strokeWidth={2} />
                          <span>Destination details</span>
                        </Link>
                      )}
                    </div>

                    {stop.localTip && (
                      <div className="mt-1 rounded-r-[12px] bg-blue/15 border-l-2 border-lime p-3 flex flex-col gap-1">
                        <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-lime">
                          Local tip · {stop.localTip.author}
                        </span>
                        <p className="text-xs leading-5 text-pale/95">
                          {stop.localTip.note}
                        </p>
                      </div>
                    )}

                    {stop.travelToNext && (
                      <div className="mt-1 pt-2 border-t border-line/70 flex items-center gap-1.5 text-xs text-muted">
                        <Route className="size-3.5 text-steel shrink-0" strokeWidth={2} />
                        <span>{isSample ? `Approx. ${stop.travelToNext}` : stop.travelToNext}</span>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="lg:col-span-7 lg:sticky lg:top-6 h-64 sm:h-80 lg:h-[520px]">
          <TripMapLazy
            stops={mapStops}
            selectedStopId={selectedStopId}
            onSelectStop={(id) => setSelectedStopId(id)}
          />
        </div>
      </div>
    </div>
  );
}
