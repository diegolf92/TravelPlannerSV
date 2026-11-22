"use client";

import Image from "next/image";
import SplitText from "@/components/reactbits/SplitText";
import { HomePromptForm } from "./home-prompt-form";

export function HomeFinalCta() {
  return (
    <section
      aria-label="Start planning your trip"
      className="relative min-h-[80vh] flex items-end overflow-hidden bg-navy"
    >
      <Image
        src="/images/home/cta-atardecer.jpg"
        alt="Golden sunset over the Pacific coast of El Salvador"
        fill
        sizes="100vw"
        className="object-cover"
      />

      {/* Velo ligero: la foto se ve, el texto se lee. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-navy/15"
      />
      {/* Arriba se funde con la sección anterior; abajo da contraste al texto y al footer. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[22%] bg-gradient-to-b from-navy to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-navy/95 via-navy/45 to-transparent"
      />

      <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-16 sm:py-20 lg:py-28 flex flex-col items-start gap-6 sm:gap-8">
        <SplitText
          text="Your trip starts with one sentence."
          tag="h2"
          splitType="words"
          effect="rise"
          mask
          trigger="view"
          delay={60}
          duration={1.1}
          textAlign="left"
          className="font-display font-semibold text-4xl sm:text-5xl lg:text-7xl leading-[1.06] tracking-[-0.02em] text-pale pb-[0.08em] max-w-[14ch] text-balance"
        />

        <HomePromptForm />
      </div>
    </section>
  );
}
