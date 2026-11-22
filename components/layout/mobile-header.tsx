"use client";

import Link from "next/link";
import { Route } from "lucide-react";
import { SAMPLE_ITINERARY_HREF } from "@/lib/nav-items";
import { Logo } from "@/components/layout/logo";

export function MobileHeader() {
  return (
    <header className="sticky top-0 z-30 flex lg:hidden h-[var(--kai-mobile-header-h)] items-center justify-between bg-navy/80 backdrop-blur border-b border-line px-4">
      <Link
        href="/"
        aria-label="Kai — home"
        className="inline-flex items-center gap-2.5 rounded-full py-1 pr-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
      >
        <Logo variant="compact" className="h-8" />
        <span className="font-display text-base font-semibold tracking-tight text-pale">kai</span>
      </Link>

      <Link
        href={SAMPLE_ITINERARY_HREF}
        className="inline-flex items-center gap-1.5 rounded-full h-9 px-3.5 bg-navy-800 border border-line text-xs font-semibold text-pale hover:bg-navy-700 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
      >
        <Route className="size-3.5 text-lime" strokeWidth={2.25} />
        <span>Sample trip</span>
      </Link>
    </header>
  );
}
