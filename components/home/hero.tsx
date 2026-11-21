import Link from "next/link";
import { Mountain } from "lucide-react";
import { DESTINATIONS } from "@/lib/destinations";
import { LocalPickBadge } from "@/components/ui/local-pick-badge";

export function Hero() {
  const santaAna =
    DESTINATIONS.find((d) => d.id === "santa-ana-volcano") ?? DESTINATIONS[0];

  return (
    <section
      aria-labelledby="kai-hero-heading"
      className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center"
    >
      <div className="lg:col-span-7 flex flex-col gap-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-lime">
          AI TRAVEL PLANNING FOR EL SALVADOR
        </p>

        <h1
          id="kai-hero-heading"
          className="font-display text-[40px] leading-[44px] sm:text-[48px] sm:leading-[52px] lg:text-[56px] lg:leading-[60px] font-semibold tracking-tight text-pale"
        >
          Plan your trip with people who actually live here.
        </h1>

        <p className="text-[15px] leading-6 text-steel max-w-xl">
          Kai builds practical El Salvador itineraries shaped by local surf
          instructors, mountain guides, coffee growers, and neighborhood cooks—never
          generic travel filler.
        </p>

        <div className="pt-1 flex flex-wrap items-center gap-3">
          <Link
            href="/chat"
            className="inline-flex items-center justify-center rounded-full bg-lime text-navy font-semibold text-sm px-5 h-11 hover:bg-lime-hover active:scale-[0.97] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
          >
            Plan my trip
          </Link>
          <Link
            href="/trips/surf-and-volcanoes-3d"
            className="inline-flex items-center justify-center rounded-full border border-line text-pale font-semibold text-sm px-5 h-11 hover:bg-navy-700 active:scale-[0.97] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
          >
            See sample itinerary
          </Link>
        </div>
      </div>

      <div className="lg:col-span-5">
        <div className="relative rounded-[28px] bg-navy-800 border border-line p-4 sm:p-5 flex flex-col gap-4">
          <div className="relative h-48 sm:h-56 w-full rounded-[20px] bg-brand-deep overflow-hidden flex items-center justify-center">
            <Mountain className="size-14 text-lime/90" strokeWidth={2} />
            <div className="photo-overlay pointer-events-none absolute inset-0" />
            <div className="absolute top-3 left-3">
              <LocalPickBadge />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-lime">
                Local pick · Santa Ana Volcano
              </span>
              <span className="text-xs font-medium text-muted">
                by Carlos, guía
              </span>
            </div>
            <p className="text-[13px] leading-5 text-steel">
              “Leave before 7:30 am so you hit the crater rim before mountain
              clouds roll in and wind picks up.”
            </p>
            <Link
              href={`/destinations/${santaAna.id}`}
              className="mt-1 inline-flex items-center text-xs font-semibold text-blue-soft hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime rounded-sm w-fit"
            >
              Explore Santa Ana Volcano
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
