"use client";

import ScrollExpand from "@/components/reactbits/ScrollExpand";
import CountUp from "@/components/reactbits/CountUp";
import { STATS } from "@/lib/home-content";
import { useIsMobile } from "./use-is-mobile";

export function HomeExpand() {
  const isMobile = useIsMobile();

  return (
    <section aria-label="Scale of El Salvador" className="bg-navy">
      <ScrollExpand
        useWindowScroll
        src="/images/home/expand-izalco.jpg"
        alt="Izalco volcano rising above green highlands in western El Salvador"
        title="Beach at breakfast. Volcano by lunch."
        scrollHint="Scroll"
        startWidth={isMobile ? 82 : 42}
        startHeight={isMobile ? 46 : 58}
        startRadius={28}
        endRadius={0}
        mediaZoom={1.2}
        scrollDistance={1.2}
        holdDistance={0.5}
        overlayScrim={0.5}
        className="font-display"
      >
        <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-10 flex flex-col gap-8 sm:gap-10">
          <p className="text-lg lg:text-2xl text-pale max-w-xl text-pretty">
            Most of the country is under three hours from San Salvador.
          </p>

          <div className="flex flex-col sm:flex-row sm:items-end gap-8 sm:gap-14 lg:gap-20">
            {STATS.map((stat) => (
              <div key={stat.label} className="flex flex-col gap-1">
                <span className="font-display font-semibold text-5xl lg:text-7xl text-lime tabular-nums leading-none">
                  <CountUp
                    to={stat.to}
                    suffix={stat.suffix}
                    separator={stat.separator}
                    duration={stat.to > 1000 ? 2 : 1.6}
                    className="font-display"
                  />
                </span>
                <span className="text-sm text-steel">{stat.label}</span>
              </div>
            ))}
          </div>
        </div>
      </ScrollExpand>
    </section>
  );
}
