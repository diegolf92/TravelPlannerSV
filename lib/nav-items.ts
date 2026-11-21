import type { LucideIcon } from "lucide-react";
import { Compass, Heart, MessageSquare, Settings } from "lucide-react";

export type NavItem = {
  label: string;
  icon: LucideIcon;
  active?: boolean;
};

export const navItems: NavItem[] = [
  { label: "Explore", icon: Compass, active: true },
  { label: "Messages", icon: MessageSquare },
  { label: "Saved Places", icon: Heart },
  { label: "Settings", icon: Settings },
];
