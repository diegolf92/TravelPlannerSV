"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import SplitText from "@/components/reactbits/SplitText";
import RotatingText from "@/components/reactbits/RotatingText";
import { useKaiStore } from "@/lib/store";
import {
  HERO_SLIDES,
  QUICK_PROMPTS,
  ROTATING_INTERESTS,
} from "@/lib/home-content";
import { HomePromptForm } from "./home-prompt-form";

export function HomeHero() {
  const router = useRouter();
  const [activeIndex, setActiveIndex] = useState(0);
  const [inputFocused, setInputFocused] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const slideCount = HERO_SLIDES.length;
  const intervalMs = reducedMotion ? 10000 : 6500;
  const isPaused = inputFocused || tabHidden;

  useEffect(() => {
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => setReducedMotion(mql.matches);
    updateMotion();
    mql.addEventListener("change", updateMotion);

    const onVisibility = () => {
      setTabHidden(document.visibilityState === "hidden");
    };
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      mql.removeEventListener("change", updateMotion);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % slideCount);
  }, [slideCount]);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + slideCount) % slideCount);
  }, [slideCount]);

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(goNext, intervalMs);
    return () => window.clearInterval(timer);
  }, [isPaused, intervalMs, goNext, activeIndex]);

  function startPlanning(prompt: string) {
    const text = prompt.trim();
    if (text) {
      useKaiStore.getState().setPendingPrompt(text);
    }
    router.push("/plan");
  }

  const currentSlide = HERO_SLIDES[activeIndex] ?? HERO_SLIDES[0];
  const slideLabel = `${String(activeIndex + 1).padStart(2, "0")} / ${String(slideCount).padStart(2, "0")}`;

  return (
    <section
      aria-label="Featured destinations in El Salvador"
      className="relative min-h-[max(100dvh,640px)] overflow-hidden bg-navy"
    >
      {/* Background photos */}
      <div className="absolute inset-0">
        {HERO_SLIDES.map((slide, idx) => {
          const isActive = idx === activeIndex;
          return (
            <div
              key={slide.src}
              aria-hidden={!isActive}
              className={`absolute inset-0 transition-opacity duration-[1400ms] ease-kai ${
                isActive ? "opacity-100" : "opacity-0"
              }`}
            >
              <Image
                src={slide.src}
                alt={slide.alt}
                fill
                sizes="100vw"
                priority={idx === 0}
                className={`object-cover ${
                  reducedMotion
                    ? "scale-100"
                    : isActive
                      ? "scale-[1.08] transition-transform duration-[7000ms] ease-linear"
                      : "scale-100 transition-transform duration-500 ease-out"
                }`}
              />
            </div>
          );
        })}
      </div>

      {/* Readability overlays */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-navy/15"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[30%] bg-gradient-to-b from-navy/70 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-navy via-navy/70 to-transparent"
      />

      {/* Foreground content */}
      {/* pt reserva el alto del header fijo: si el texto no cabe, el hero crece hacia abajo
          en lugar de meterse debajo del logo. */}
      <div className="relative z-10 min-h-[max(100dvh,640px)] max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 flex flex-col justify-end pt-24 lg:pt-32 pb-12 sm:pb-16 lg:pb-24">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="flex flex-col items-start gap-4 sm:gap-5 max-w-3xl">
            <p className="text-[11px] lg:text-xs font-semibold uppercase tracking-[0.14em] text-lime">
              AI TRAVEL PLANNING FOR EL SALVADOR
            </p>

            <SplitText
              text="El Salvador, planned by people who live here."
              tag="h1"
              splitType="words"
              effect="rise"
              mask
              trigger="load"
              delay={60}
              duration={1.1}
              textAlign="left"
              className="font-display font-semibold text-pale text-[44px] leading-[1.04] sm:text-6xl lg:text-[88px] tracking-[-0.03em] pb-[0.08em] max-w-[13ch] text-balance"
            />

            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2 text-lg lg:text-2xl text-steel">
              <span>Tell Kai you want</span>
              <RotatingText
                texts={ROTATING_INTERESTS}
                effect="slide"
                direction="up"
                rotationInterval={2600}
                splitBy="characters"
                staggerDuration={0.015}
                staggerFrom="first"
                mainClassName="inline-flex overflow-hidden rounded-full bg-lime text-navy font-semibold px-3 py-0.5 align-middle"
                splitLevelClassName="overflow-hidden"
              />
            </div>

            {/* Mobile slide indicator & controls above form */}
            <div className="flex lg:hidden items-center justify-between w-full gap-4 pt-1">
              <div className="flex items-center gap-3 min-w-0">
                <span className="font-display text-xs tabular-nums text-pale shrink-0">
                  {slideLabel}
                </span>
                <span className="text-xs text-steel truncate">
                  {currentSlide.place} · {currentSlide.region}
                </span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous destination photo"
                  className="size-8 rounded-full border border-pale/25 bg-navy/40 text-pale grid place-items-center hover:bg-navy/70 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
                >
                  <ChevronLeft className="size-5" strokeWidth={2} />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next destination photo"
                  className="size-8 rounded-full border border-pale/25 bg-navy/40 text-pale grid place-items-center hover:bg-navy/70 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
                >
                  <ChevronRight className="size-5" strokeWidth={2} />
                </button>
              </div>
            </div>

            <HomePromptForm onFocusChange={setInputFocused} />

            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              {QUICK_PROMPTS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => startPlanning(chip)}
                  className="rounded-full border border-pale/25 bg-navy/40 backdrop-blur text-xs text-pale px-3.5 py-1.5 hover:bg-navy/70 hover:border-pale/50 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>

          {/* Desktop slide counter, progress line & arrows */}
          <div className="hidden lg:flex flex-col items-end gap-3 shrink-0 min-w-[230px]">
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="font-display text-sm tabular-nums text-pale">
                  {slideLabel}
                </p>
                <p className="text-xs text-steel">
                  {currentSlide.place} · {currentSlide.region}
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous destination photo"
                  className="size-9 rounded-full border border-pale/25 bg-navy/40 backdrop-blur text-pale grid place-items-center hover:bg-navy/70 hover:border-pale/50 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
                >
                  <ChevronLeft className="size-5" strokeWidth={2} />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next destination photo"
                  className="size-9 rounded-full border border-pale/25 bg-navy/40 backdrop-blur text-pale grid place-items-center hover:bg-navy/70 hover:border-pale/50 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
                >
                  <ChevronRight className="size-5" strokeWidth={2} />
                </button>
              </div>
            </div>

            <div className="w-full h-px bg-pale/20 overflow-hidden">
              <div
                key={`${activeIndex}-${intervalMs}`}
                style={{
                  animationDuration: `${intervalMs}ms`,
                  animationPlayState: isPaused ? "paused" : "running",
                }}
                className="h-full w-full bg-lime kai-progress-fill"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
