"use client";

import { useEffect, useState, type RefObject } from "react";
import { NO_INSETS, type MapInsets } from "@/lib/map-insets";

/**
 * Measures how much of the map canvas is covered by the floating UI marked
 * with `data-map-occluder` (status bar, panels, mobile sheet), so the map can
 * frame and focus places in the part that's actually visible.
 *
 * Each occluder's side is inferred from its geometry — wide elements cover
 * the top or bottom, narrow ones the left or right — so the same panel counts
 * as a side panel on desktop and as a bottom sheet on mobile.
 */
export function useMapInsets(canvasRef: RefObject<HTMLElement | null>): MapInsets {
  const [insets, setInsets] = useState<MapInsets>(NO_INSETS);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const occluders = [...canvas.querySelectorAll<HTMLElement>("[data-map-occluder]")];

    const measure = () => {
      const c = canvas.getBoundingClientRect();
      const next: MapInsets = { top: 0, right: 0, bottom: 0, left: 0 };
      for (const el of occluders) {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        if (r.width > c.width * 0.6) {
          if (r.top + r.height / 2 < c.top + c.height / 2) next.top = Math.max(next.top, r.bottom - c.top);
          else next.bottom = Math.max(next.bottom, c.bottom - r.top);
        } else if (r.left + r.width / 2 < c.left + c.width / 2) {
          next.left = Math.max(next.left, r.right - c.left);
        } else {
          next.right = Math.max(next.right, c.right - r.left);
        }
      }
      const rounded: MapInsets = {
        top: Math.round(next.top),
        right: Math.round(next.right),
        bottom: Math.round(next.bottom),
        left: Math.round(next.left),
      };
      setInsets((prev) =>
        prev.top === rounded.top &&
        prev.right === rounded.right &&
        prev.bottom === rounded.bottom &&
        prev.left === rounded.left
          ? prev
          : rounded,
      );
    };

    // Fires once on observe and again whenever the canvas or any panel
    // appears, disappears or changes size.
    const observer = new ResizeObserver(measure);
    observer.observe(canvas);
    occluders.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [canvasRef]);

  return insets;
}
