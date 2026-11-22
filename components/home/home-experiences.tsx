"use client";

import { useRouter } from "next/navigation";
import AccordionGallery from "@/components/reactbits/AccordionGallery";
import { EXPERIENCES } from "@/lib/home-content";
import { useKaiStore } from "@/lib/store";

export function HomeExperiences() {
  const router = useRouter();

  function startPlanning(prompt: string) {
    const text = prompt.trim();
    if (text) {
      useKaiStore.getState().setPendingPrompt(text);
    }
    router.push("/plan");
  }

  function handleGalleryClick(e: React.MouseEvent<HTMLDivElement>) {
    const panel = (e.target as HTMLElement).closest(
      '[role="listitem"][aria-current="true"]'
    );
    const label = panel?.getAttribute("aria-label");
    const experience = EXPERIENCES.find((x) => x.label === label);
    if (experience) startPlanning(experience.prompt);
  }

  return (
    <section
      id="experiences"
      className="bg-navy py-24 lg:py-36 scroll-mt-20"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 flex flex-col gap-12 lg:gap-16">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <h2 className="font-display font-semibold text-4xl lg:text-6xl tracking-[-0.02em] text-pale text-balance">
            Pick a starting point
          </h2>
          <p className="text-steel text-base lg:text-lg max-w-md text-pretty">
            Five ways people fall for El Salvador. Open one and Kai starts your plan from there.
          </p>
        </div>

        <div className="flex flex-col gap-4">
          <div onClick={handleGalleryClick} className="cursor-pointer">
            <AccordionGallery
              items={EXPERIENCES.map((x) => ({
                image: x.image,
                label: x.label,
                alt: x.label,
              }))}
              defaultIndex={0}
              height={540}
              gap={10}
              radius={20}
              expandRatio={0.5}
              tilt={0}
              parallax={0.4}
              trigger="hover"
              grayscale={false}
              showLabels
              accentColor="#d2ff43"
              overlayColor="#162542"
              textColor="#eaf4fd"
            />
          </div>

          <p className="text-xs text-muted">
            Tap a photo to open it. Tap it again to start planning.
          </p>
        </div>
      </div>
    </section>
  );
}
