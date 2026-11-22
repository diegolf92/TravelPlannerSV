import type { Map as LeafletMap } from "leaflet";

/**
 * Tears a Leaflet map down safely, even mid-animation.
 *
 * Leaflet 1.9 finishes zoom animations from an untracked 250 ms timeout
 * (`_animateZoom` → `setTimeout(_onZoomTransitionEnd)`), which `remove()`
 * does not cancel. If the map is removed during a zoom — e.g. the route is
 * hidden by Next.js's <Activity> right after the map re-framed — that timeout
 * later reads the removed panes and throws "Cannot read properties of
 * undefined (reading '_leaflet_pos')". `_onZoomTransitionEnd` returns early
 * when no zoom is animating, so clearing that flag first makes it a no-op.
 */
export function destroyLeafletMap(map: LeafletMap): void {
  map.stop();
  (map as LeafletMap & { _animatingZoom?: boolean })._animatingZoom = false;
  map.remove();
}
