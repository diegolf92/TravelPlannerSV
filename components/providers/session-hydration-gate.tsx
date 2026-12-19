"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useTravelStore } from "@/stores/travel-store";

/**
 * Loads the persisted travel session from localStorage and only then
 * renders the app.
 *
 * The travel store uses `skipHydration: true` specifically so this is a
 * deliberate, explicit step rather than something zustand does on its own
 * at import time (which would run on the client before React's hydration
 * pass and desync from the server-rendered markup). The server render and
 * the client's first render both use the store's empty defaults, so there's
 * no mismatch.
 *
 * Children are always rendered (never `return null`): with Cache Components,
 * a segment that isn't rendered on the server is dropped from the prerender
 * and Next.js can't validate it for instant navigation. Instead, they stay
 * hidden until rehydration finishes, so a returning user's restored session
 * still appears all at once instead of flashing from empty defaults.
 * `display: contents` keeps the wrapper out of the layout once visible.
 */
export function SessionHydrationGate({ children }: { children: ReactNode }) {
  const [hasHydrated, setHasHydrated] = useState(false);
  // The home page doesn't show session data, so it never waits for it.
  const pathname = usePathname();
  const isHome = pathname === "/" || pathname.startsWith("/admin");

  useEffect(() => {
    useTravelStore.persist.rehydrate().finally(() => setHasHydrated(true));
  }, []);

  return <div style={{ display: hasHydrated || isHome ? "contents" : "none" }}>{children}</div>;
}
