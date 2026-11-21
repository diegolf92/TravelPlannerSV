export type NavItemId = "explore" | "chat" | "trips" | "saved" | "settings";

export type NavItem = {
  id: NavItemId;
  label: string;
  mobileLabel: string;
  href: string;
  icon: "Compass" | "MessageCircle" | "Route" | "Heart" | "Settings";
  showInMobileBar: boolean;
  isBottomPinned?: boolean;
};

export const NAV_ITEMS: NavItem[] = [
  {
    id: "explore",
    label: "Explore",
    mobileLabel: "Explore",
    href: "/",
    icon: "Compass",
    showInMobileBar: true,
  },
  {
    id: "chat",
    label: "Chat with Kai",
    mobileLabel: "Chat",
    href: "/chat",
    icon: "MessageCircle",
    showInMobileBar: true,
  },
  {
    id: "trips",
    label: "My Trips",
    mobileLabel: "Trips",
    href: "/trips",
    icon: "Route",
    showInMobileBar: true,
  },
  {
    id: "saved",
    label: "Saved",
    mobileLabel: "Saved",
    href: "/saved",
    icon: "Heart",
    showInMobileBar: true,
  },
  {
    id: "settings",
    label: "Settings",
    mobileLabel: "Settings",
    href: "/?view=settings",
    icon: "Settings",
    showInMobileBar: false,
    isBottomPinned: true,
  },
];
