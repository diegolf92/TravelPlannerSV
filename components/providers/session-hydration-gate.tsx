"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useTravelStore } from "@/stores/travel-store";

/**
 * Loads the persisted travel session from localStorage and only then
 * renders the app.
 *
 * The travel store uses `skipHydration: true` specifically so this is a
 * deliberate, explicit step rather than something zustand does on its own
 * at import time (which would run on the client before React's hydration
 * pass and desync from the server-rendered markup). Gating children behind
 * `hasHydrated` means the server render and the client's first render both
 * render nothing here, so there's no mismatch — and it means a returning
 * user's restored session appears all at once instead of the UI flashing
 * from its empty defaults to the restored data a moment later.
 */
export function SessionHydrationGate({ children }: { children: ReactNode }) {
  const [hasHydrated, setHasHydrated] = useState(false);

  useEffect(() => {
    useTravelStore.persist.rehydrate().finally(() => setHasHydrated(true));
  }, []);

  if (!hasHydrated) return null;

  return <>{children}</>;
}
