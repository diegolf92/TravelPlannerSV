// Shared basemap for every Leaflet map in KAI: Esri "Light Gray Canvas", a
// minimalist, low-detail light basemap (muted land, soft boundaries, a
// separate subtle label layer) that lets KAI's markers and route stand out.
//
// Why Esri rather than CARTO Positron: CARTO's public basemap URLs now return
// an "API KEY REQUIRED" image for every request without a CARTO key. Esri's
// Light Gray Canvas tiles load without a key.
//
// Usage terms: Esri basemaps require visible attribution ("Powered by Esri"
// plus data sources), shown on both maps. Keyless use of these services is
// fine for development and demos; for production traffic Esri expects an
// ArcGIS Location Platform account/API key — swap the URLs here if needed.
// Tiles must not be bulk-downloaded or cached outside the browser.

export type BasemapLayer = {
  url: string;
  /** Highest zoom the service has tiles for; Leaflet upscales beyond it. */
  maxNativeZoom: number;
};

const ESRI_SERVICES = "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas";

export const BASEMAP = {
  layers: [
    { url: `${ESRI_SERVICES}/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}`, maxNativeZoom: 16 },
    { url: `${ESRI_SERVICES}/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}`, maxNativeZoom: 16 },
  ] satisfies BasemapLayer[],
  maxZoom: 17,
  /** Attribution text required by Esri (HTML, for Leaflet's attribution control). */
  attributionHtml:
    'Powered by <a href="https://www.esri.com">Esri</a> | Sources: Esri, HERE, Garmin, &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, and the GIS User Community',
  /** Background shown before tiles load, matching the basemap's land color. */
  backgroundColor: "#e6e6e3",
  referrerPolicy: "strict-origin-when-cross-origin" as const,
};
