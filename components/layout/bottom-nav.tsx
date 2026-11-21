"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, Heart, MessageCircle, Route } from "lucide-react";
import { NAV_ITEMS, type NavItem } from "@/lib/nav-items";

function BottomIcon({
  name,
  active,
}: {
  name: NavItem["icon"];
  active: boolean;
}) {
  const cls = `size-[22px] ${active ? "text-lime" : "text-steel"}`;
  switch (name) {
    case "Compass":
      return <Compass className={cls} strokeWidth={2} />;
    case "MessageCircle":
      return <MessageCircle className={cls} strokeWidth={2} />;
    case "Route":
      return <Route className={cls} strokeWidth={2} />;
    case "Heart":
      return <Heart className={cls} strokeWidth={2} />;
    case "Settings":
      return <Compass className={cls} strokeWidth={2} />;
  }
}

export function BottomNav() {
  const pathname = usePathname();
  const mobileItems = NAV_ITEMS.filter((item) => item.showInMobileBar);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 inset-x-0 z-30 flex lg:hidden items-center justify-around bg-navy-950/95 backdrop-blur border-t border-line pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))]"
    >
      {mobileItems.map((item) => {
        const active = isActive(item.href);
        return (
          <Link
            key={item.id}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className="flex min-h-11 min-w-14 flex-col items-center justify-center gap-0.5 rounded-full px-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
          >
            <BottomIcon name={item.icon} active={active} />
            <span
              className={`text-[11px] leading-tight ${
                active ? "text-lime font-semibold" : "text-steel font-medium"
              }`}
            >
              {item.mobileLabel}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
