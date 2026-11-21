import type { LucideIcon } from "lucide-react";
import { Flame, Landmark, Mountain, Sunrise, TreePalm, Waves } from "lucide-react";

export type Destination = {
  id: string;
  name: string;
  region: string;
  category: string;
  description: string;
  rating: number;
  duration: string;
  icon: LucideIcon;
  gradient: string;
};

// Mock data only — for UI shell purposes. No live content or AI calls.
export const destinations: Destination[] = [
  {
    id: "el-tunco",
    name: "El Tunco Beach",
    region: "La Libertad",
    category: "Surf Town",
    description:
      "A laid-back Pacific surf village with volcanic black-sand shores, beachfront hostels, and golden sunsets.",
    rating: 4.8,
    duration: "2–3 days",
    icon: Waves,
    gradient: "from-electric/90 via-electric/70 to-navy",
  },
  {
    id: "santa-ana",
    name: "Santa Ana Volcano",
    region: "Santa Ana",
    category: "Volcano Hike",
    description:
      "Climb El Salvador's tallest volcano for a sulfuric turquoise crater lake and sweeping views at the summit.",
    rating: 4.9,
    duration: "Half-day",
    icon: Mountain,
    gradient: "from-navy via-navy/80 to-electric/60",
  },
  {
    id: "ruta-de-las-flores",
    name: "Ruta de las Flores",
    region: "Ahuachapán & Sonsonate",
    category: "Scenic Route",
    description:
      "A flower-lined mountain route through colorful colonial towns, coffee farms, and weekend food fairs.",
    rating: 4.7,
    duration: "Full day",
    icon: TreePalm,
    gradient: "from-electric/80 via-electric/50 to-lime/40",
  },
  {
    id: "suchitoto",
    name: "Suchitoto",
    region: "Cuscatlán",
    category: "Colonial Town",
    description:
      "Cobblestone streets, whitewashed colonial architecture, and lakeside views over Embalse Cerrón Grande.",
    rating: 4.6,
    duration: "1–2 days",
    icon: Landmark,
    gradient: "from-navy via-electric/60 to-electric/90",
  },
  {
    id: "joya-de-ceren",
    name: "Joya de Cerén",
    region: "La Libertad",
    category: "UNESCO Site",
    description:
      "The 'Pompeii of the Americas' — remarkably preserved Maya farming village buried in volcanic ash.",
    rating: 4.5,
    duration: "Half-day",
    icon: Landmark,
    gradient: "from-electric/70 via-navy/70 to-navy",
  },
  {
    id: "el-zonte",
    name: "El Zonte (Bitcoin Beach)",
    region: "La Libertad",
    category: "Beach Town",
    description:
      "A charming surf beach known worldwide as 'Bitcoin Beach', with a relaxed café and co-working scene.",
    rating: 4.7,
    duration: "2–3 days",
    icon: Flame,
    gradient: "from-electric/90 via-lime/30 to-navy/80",
  },
];

export const quickPrompts: { label: string; icon: LucideIcon }[] = [
  { label: "3-day surf trip on the coast", icon: Waves },
  { label: "Hike a volcano this weekend", icon: Mountain },
  { label: "Explore colonial towns & coffee farms", icon: Landmark },
  { label: "Best sunrise viewpoints", icon: Sunrise },
];
