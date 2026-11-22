"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import AnimatedContent from "@/components/reactbits/AnimatedContent";
import { STEPS } from "@/lib/home-content";

export function HomeHowItWorks() {
  return (
    <section
      id="how-it-works"
      className="bg-navy py-24 lg:py-36 scroll-mt-20"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 flex flex-col gap-12 lg:gap-16">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <h2 className="font-display font-semibold text-4xl lg:text-6xl tracking-[-0.02em] text-pale text-balance">
            How Kai works
          </h2>
          <p className="text-steel text-base lg:text-lg max-w-md text-pretty">
            Three steps. No forms.
          </p>
        </div>

        <div className="flex flex-col border-b border-line">
          {STEPS.map((step, i) => (
            <AnimatedContent
              key={step.number}
              distance={40}
              duration={0.8}
              ease="power3.out"
              threshold={0.2}
              delay={i * 0.08}
            >
              <div className="border-t border-line grid grid-cols-1 lg:grid-cols-12 gap-4 py-8 lg:py-10 items-baseline">
                <span className="lg:col-span-2 font-display font-semibold text-5xl lg:text-7xl text-lime/90 tabular-nums leading-none">
                  {step.number}
                </span>
                <h3 className="lg:col-span-4 font-display font-semibold text-2xl lg:text-3xl text-pale text-balance">
                  {step.title}
                </h3>
                <p className="lg:col-span-6 text-steel text-base lg:text-lg text-pretty">
                  {step.body}
                </p>
              </div>
            </AnimatedContent>
          ))}
        </div>

        <div>
          <Link
            href="/trips/surf-and-volcanoes-3d"
            className="inline-flex items-center gap-2 text-base font-medium text-pale underline underline-offset-4 hover:text-lime transition-colors rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
          >
            <span>See a sample trip</span>
            <ArrowRight className="size-4" strokeWidth={2} />
          </Link>
        </div>
      </div>
    </section>
  );
}
