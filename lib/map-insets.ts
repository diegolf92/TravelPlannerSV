// Kept free of Leaflet imports so layout code can use it during server rendering.

/** Pixels of the map covered by floating UI on each side; framing and focus avoid them. */
export type MapInsets = { top: number; right: number; bottom: number; left: number };

export const NO_INSETS: MapInsets = { top: 0, right: 0, bottom: 0, left: 0 };
