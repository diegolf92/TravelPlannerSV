"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";

export function HomeHeader() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 h-16 lg:h-20 transition-all duration-[320ms] ease-kai ${
        scrolled
          ? "bg-navy/85 backdrop-blur-md border-b border-line"
          : "bg-transparent border-b border-transparent"
      }`}
    >
      <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-6">
        <Link
          href="/"
          aria-label="Kai home"
          className="inline-flex items-center rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
        >
          <Image
            src="/brand/kai-logo-horizontal-lime.png"
            alt="Kai"
            width={2250}
            height={1159}
            priority
            className="h-8 lg:h-9 w-auto object-contain"
          />
        </Link>

        <div className="flex items-center gap-8">
          <nav
            aria-label="Primary"
            className="hidden lg:flex items-center gap-7"
          >
            <a
              href="#experiences"
              className="text-sm text-pale/80 hover:text-pale transition-colors rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
            >
              Experiences
            </a>
            <a
              href="#how-it-works"
              className="text-sm text-pale/80 hover:text-pale transition-colors rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
            >
              How it works
            </a>
            <Link
              href="/trips/surf-and-volcanoes-3d"
              className="text-sm text-pale/80 hover:text-pale transition-colors rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
            >
              Sample trip
            </Link>
          </nav>

          <Link
            href="/plan"
            className="inline-flex items-center justify-center rounded-full border border-pale/30 bg-pale/10 text-pale text-sm font-medium px-4 h-10 hover:bg-pale/20 hover:border-pale/50 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
          >
            Start planning
          </Link>
        </div>
      </div>
    </header>
  );
}
