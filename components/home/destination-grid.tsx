"use client";

import {
  Coffee,
  Compass,
  Landmark,
  Mountain,
  Waves,
} from "lucide-react";
import {
  DESTINATIONS,
  DESTINATION_FILTERS,
  type DestinationCategory,
} from "@/lib/destinations";
import { DestinationCard } from "@/components/ui/destination-card";
import { useKaiStore } from "@/lib/store";

function FilterIcon({
  filter,
  active,
}: {
  filter: "All" | DestinationCategory;
  active: boolean;
}) {
  const cls = `size-3.5 shrink-0 ${active ? "text-navy" : "text-steel"}`;
  switch (filter) {
    case "All":
      return <Compass className={cls} strokeWidth={2.25} />;
    case "Beaches":
      return <Waves className={cls} strokeWidth={2.25} />;
    case "Volcanoes":
      return <Mountain className={cls} strokeWidth={2.25} />;
    case "Colonial towns":
      return <Landmark className={cls} strokeWidth={2.25} />;
    case "Coffee":
      return <Coffee className={cls} strokeWidth={2.25} />;
  }
}

export function DestinationGrid() {
  const selectedCategory = useKaiStore((s) => s.selectedCategory);
  const setSelectedCategory = useKaiStore((s) => s.setSelectedCategory);

  const filtered =
    selectedCategory === "All"
      ? DESTINATIONS
      : DESTINATIONS.filter((d) => d.category === selectedCategory);

  return (
    <section
      aria-labelledby="inspiration-heading"
      className="flex flex-col gap-5"
    >
      <div className="flex flex-col gap-3">
        <h2
          id="inspiration-heading"
          className="font-display text-[22px] leading-[28px] font-semibold text-pale"
        >
          Inspiration for your trip
        </h2>

        <div
          role="tablist"
          aria-label="Filter destinations by category"
          className="flex items-center gap-2 overflow-x-auto pb-1"
        >
          {DESTINATION_FILTERS.map((filter) => {
            const active = selectedCategory === filter;
            return (
              <button
                key={filter}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(filter)}
                className={`inline-flex items-center gap-1.5 rounded-full h-9 px-3.5 text-[13px] font-medium whitespace-nowrap shrink-0 transition-all duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime ${
                  active
                    ? "bg-lime text-navy border border-lime font-semibold"
                    : "bg-navy-800 border border-line text-steel hover:border-lime/40 hover:text-pale"
                }`}
              >
                <FilterIcon filter={filter} active={active} />
                <span>{filter}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((dest) => (
          <DestinationCard
            key={dest.id}
            destination={dest}
            variant={selectedCategory === "All" && dest.featured ? "featured" : "default"}
          />
        ))}
      </div>
    </section>
  );
}
