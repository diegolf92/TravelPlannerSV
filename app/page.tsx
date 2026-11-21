import Link from "next/link";
import { Compass, Mountain, Waves } from "lucide-react";
import { DESTINATIONS } from "@/lib/destinations";
import { Hero } from "@/components/home/hero";
import { ConversationalInput } from "@/components/home/conversational-input";
import { DestinationDiscovery } from "@/components/discovery/destination-discovery";
import { ItineraryPlanner } from "@/components/itinerary/itinerary-planner";
import { DestinationGrid } from "@/components/home/destination-grid";
import { DestinationCard } from "@/components/ui/destination-card";

const STATS = [
  { label: "20+ volcanoes", icon: "Mountain" as const },
  { label: "300 km of Pacific coast", icon: "Waves" as const },
  { label: "120+ local guides", icon: "Compass" as const },
];

const HOW_KAI_WORKS = [
  {
    step: "1",
    title: "Tell Kai what you love",
    description:
      "Share your dates, pace, and interests—morning surf, volcano hikes, coffee farms, or quiet plazas.",
  },
  {
    step: "2",
    title: "Locals' knowledge shapes the plan",
    description:
      "Every stop carries real local context—tide timing, early trail hours, and neighborhood spots locals trust.",
  },
  {
    step: "3",
    title: "Travel with your itinerary & map",
    description:
      "Follow a day-by-day route across El Salvador with clear stop timing and local notes right in your pocket.",
  },
];

export default function HomePage() {
  const pickedByLocals = DESTINATIONS.filter((d) => d.pickedThisWeek);

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-10 py-6 sm:py-8 lg:py-10 flex flex-col gap-10 sm:gap-12">
      <Hero />

      <ConversationalInput />

      <DestinationDiscovery />

      <ItineraryPlanner />

      <section aria-label="El Salvador highlights" className="flex flex-wrap gap-2.5">
        {STATS.map((stat) => (
          <div
            key={stat.label}
            className="inline-flex items-center gap-2 rounded-full bg-navy-800 border border-line px-4 h-9 text-[13px] font-medium text-pale"
          >
            {stat.icon === "Mountain" && (
              <Mountain className="size-3.5 text-lime" strokeWidth={2.25} />
            )}
            {stat.icon === "Waves" && (
              <Waves className="size-3.5 text-lime" strokeWidth={2.25} />
            )}
            {stat.icon === "Compass" && (
              <Compass className="size-3.5 text-lime" strokeWidth={2.25} />
            )}
            <span>{stat.label}</span>
          </div>
        ))}
      </section>

      <section
        aria-labelledby="picked-by-locals-heading"
        className="flex flex-col gap-4"
      >
        <div className="flex items-center justify-between gap-4">
          <h2
            id="picked-by-locals-heading"
            className="font-display text-[22px] leading-[28px] font-semibold text-pale"
          >
            Picked by locals this week
          </h2>
          <Link
            href="/chat"
            className="inline-flex items-center justify-center rounded-full border border-line text-pale text-xs font-semibold px-4 h-9 hover:bg-navy-700 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
          >
            See all
          </Link>
        </div>

        <div className="flex gap-4 overflow-x-auto pb-2">
          {pickedByLocals.map((dest) => (
            <div
              key={dest.id}
              className="w-[290px] sm:w-[320px] shrink-0 flex"
            >
              <DestinationCard destination={dest} variant="compact" />
            </div>
          ))}
        </div>
      </section>

      <DestinationGrid />

      <section
        aria-labelledby="how-kai-works-heading"
        className="flex flex-col gap-5 pb-4"
      >
        <h2
          id="how-kai-works-heading"
          className="font-display text-[22px] leading-[28px] font-semibold text-pale"
        >
          How Kai works
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {HOW_KAI_WORKS.map((item) => (
            <div
              key={item.step}
              className="rounded-[20px] bg-navy-800 border border-line p-5 flex flex-col gap-3"
            >
              <span className="size-8 rounded-full bg-lime text-navy font-display text-sm font-bold grid place-items-center shrink-0">
                {item.step}
              </span>
              <h3 className="font-display text-[17px] leading-6 font-semibold text-pale">
                {item.title}
              </h3>
              <p className="text-[13px] leading-5 text-steel">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
