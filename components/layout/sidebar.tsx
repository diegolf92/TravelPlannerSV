"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Compass,
  Heart,
  MapPin,
  MessageCircle,
  Route,
  Settings,
} from "lucide-react";
import { NAV_ITEMS, type NavItem } from "@/lib/nav-items";
import { Logo } from "@/components/layout/logo";

function NavIcon({
  name,
  active,
}: {
  name: NavItem["icon"];
  active: boolean;
}) {
  const cls = `size-4 shrink-0 ${active ? "text-navy" : "text-steel"}`;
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
      return <Settings className={cls} strokeWidth={2} />;
  }
}

export function Sidebar() {
  const pathname = usePathname();

  const mainItems = NAV_ITEMS.filter((item) => !item.isBottomPinned);
  const pinnedItem = NAV_ITEMS.find((item) => item.isBottomPinned);

  const isActive = (href: string) => {
    const cleanHref = href.split("?")[0];
    if (cleanHref === "/") return pathname === "/";
    return pathname === cleanHref || pathname.startsWith(`${cleanHref}/`);
  };

  return (
    <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between lg:bg-navy-950 lg:border-r lg:border-line lg:min-h-screen lg:sticky lg:top-0">
      <div className="p-6 flex flex-col gap-7">
        <Link
          href="/"
          className="inline-flex items-center rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime"
        >
          <Logo variant="full" className="h-9" />
        </Link>

        <nav aria-label="Primary navigation" className="flex flex-col gap-1.5">
          {mainItems.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.id}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-full h-11 px-4 text-sm transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime ${
                  active
                    ? "bg-lime text-navy font-semibold"
                    : "text-steel hover:bg-navy-800 hover:text-pale"
                }`}
              >
                <NavIcon name={item.icon} active={active} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="p-6 pt-0 flex flex-col gap-4">
        {pinnedItem && (
          <Link
            href={pinnedItem.href}
            className="flex items-center gap-3 rounded-full h-11 px-4 text-sm text-steel hover:bg-navy-800 hover:text-pale transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
          >
            <NavIcon name={pinnedItem.icon} active={false} />
            <span>{pinnedItem.label}</span>
          </Link>
        )}

        <div className="rounded-[20px] bg-navy-800 border border-line p-4 flex flex-col gap-1.5">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
            <MapPin className="size-3.5 text-lime shrink-0" strokeWidth={2.25} />
            <span>Currently exploring</span>
          </div>
          <p className="font-display text-base font-semibold text-pale">
            El Salvador
          </p>
          <p className="text-xs text-steel leading-relaxed">
            AI guided by real locals across coast, volcanoes, and highlands.
          </p>
        </div>
      </div>
    </aside>
  );
}
