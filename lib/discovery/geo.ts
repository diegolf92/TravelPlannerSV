import type { DestinationArea } from "@/types/travel";

/** Generous bounding box of El Salvador (incl. Gulf of Fonseca islands). */
export const EL_SALVADOR_BBOX = { south: 13.1, west: -90.15, north: 14.46, east: -87.65 };

export function insideElSalvador(lat: number, lng: number): boolean {
  const b = EL_SALVADOR_BBOX;
  return lat >= b.south && lat <= b.north && lng >= b.west && lng <= b.east;
}

/**
 * Department capitals. A discovered place's department is the nearest
 * capital — an approximation (no boundary data), good enough to spread
 * results across the country and to say roughly where a place is.
 */
const DEPARTMENT_CAPITALS: { department: string; lat: number; lng: number }[] = [
  { department: "Ahuachapán", lat: 13.9214, lng: -89.845 },
  { department: "Santa Ana", lat: 13.9942, lng: -89.5597 },
  { department: "Sonsonate", lat: 13.7189, lng: -89.7242 },
  { department: "Chalatenango", lat: 14.0333, lng: -88.9333 },
  { department: "La Libertad", lat: 13.6769, lng: -89.2797 },
  { department: "San Salvador", lat: 13.6929, lng: -89.2182 },
  { department: "Cuscatlán", lat: 13.7167, lng: -88.9333 },
  { department: "La Paz", lat: 13.5, lng: -88.8667 },
  { department: "Cabañas", lat: 13.8667, lng: -88.6333 },
  { department: "San Vicente", lat: 13.6333, lng: -88.8 },
  { department: "Usulután", lat: 13.35, lng: -88.45 },
  { department: "San Miguel", lat: 13.4833, lng: -88.1833 },
  { department: "Morazán", lat: 13.7, lng: -88.1 },
  { department: "La Unión", lat: 13.3369, lng: -87.8439 },
];

export const DEPARTMENTS = DEPARTMENT_CAPITALS.map((d) => d.department);

/** Approximate location of a department (its capital city), or undefined for an unknown name. */
export function departmentCapital(department: string): { lat: number; lng: number } | undefined {
  const capital = DEPARTMENT_CAPITALS.find((d) => d.department === department);
  return capital ? { lat: capital.lat, lng: capital.lng } : undefined;
}

export function nearestDepartment(lat: number, lng: number): string {
  let best = DEPARTMENT_CAPITALS[0];
  let bestDistance = Infinity;
  for (const capital of DEPARTMENT_CAPITALS) {
    const d = (capital.lat - lat) ** 2 + ((capital.lng - lng) * Math.cos((lat * Math.PI) / 180)) ** 2;
    if (d < bestDistance) {
      bestDistance = d;
      best = capital;
    }
  }
  return best.department;
}

const DEPARTMENT_AREA: Record<string, DestinationArea> = {
  Ahuachapán: "west",
  "Santa Ana": "west",
  Sonsonate: "west",
  "La Libertad": "san-salvador",
  "San Salvador": "san-salvador",
  "La Paz": "san-salvador",
  Chalatenango: "north",
  Cuscatlán: "north",
  Cabañas: "north",
  "San Vicente": "east",
  Usulután: "east",
  "San Miguel": "east",
  Morazán: "east",
  "La Unión": "east",
};

/** Bounding boxes for the broad areas, used to scope live discovery queries. */
export const AREA_BBOX: Record<DestinationArea, { south: number; west: number; north: number; east: number }> = {
  coast: { south: 13.1, west: -90.15, north: 13.62, east: -87.65 },
  "san-salvador": { south: 13.45, west: -89.45, north: 13.85, east: -88.95 },
  west: { south: 13.5, west: -90.15, north: 14.46, east: -89.4 },
  north: { south: 13.75, west: -89.45, north: 14.46, east: -88.45 },
  east: { south: 13.1, west: -88.95, north: 14.2, east: -87.65 },
};

/**
 * Broad area of a discovered place. Beaches are always "coast"; anything
 * else in the coastal plain south of ~13.55° is also coast; otherwise the
 * area follows the (approximate) department.
 */
export function areaFor(lat: number, lng: number, department: string, isBeach: boolean): DestinationArea {
  if (isBeach || lat < 13.55) return "coast";
  return DEPARTMENT_AREA[department] ?? "san-salvador";
}

/** Straight-line distance in km between two coordinates. */
export function haversineKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}
