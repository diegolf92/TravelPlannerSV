"use client";

import ScrollReveal from "@/components/reactbits/ScrollReveal";

export function HomeManifesto() {
  return (
    <section aria-label="Why Kai" className="bg-navy py-24 lg:py-36">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-10">
        <div className="lg:grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-3 mb-6 lg:mb-0 lg:pt-3">
            <p className="text-[11px] lg:text-xs font-semibold uppercase tracking-[0.14em] text-lime">
              WHY KAI
            </p>
          </div>

          <div className="lg:col-span-9">
            <ScrollReveal
              splitBy="words"
              effect="fade"
              mode="scrub"
              baseOpacity={0.12}
              enableBlur
              blurStrength={4}
              baseRotation={0}
              containerClassName="my-0!"
              textClassName="font-display font-medium! text-[28px]! leading-[1.2]! sm:text-4xl! lg:text-[52px]! lg:leading-[1.1]! tracking-[-0.02em] text-pale text-balance"
            >
              Most travel apps guess. Kai listens to the people who live here — the surf instructor in El Zonte, the barista in Juayúa, the family running the pupusería on the corner — and turns what they know into a plan that fits your days.
            </ScrollReveal>
          </div>
        </div>
      </div>
    </section>
  );
}
