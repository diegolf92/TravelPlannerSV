"use client";

import { usePathname, useRouter } from "next/navigation";
import { PLANNING_MODULES } from "@/lib/nav-items";
import type { PlanningModule } from "@/lib/planning-state";
import { useKaiStore } from "@/lib/store";
import { ModuleIcon } from "@/components/layout/module-icon";
import { useModuleMeta } from "@/components/layout/use-module-meta";

/**
 * Small-screen navigation. Map closes any sheet; the other modules open as a
 * sheet over the map, and tapping the active one closes it again.
 */
export function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const mobilePanel = useKaiStore((s) => s.mobilePanel);
  const meta = useModuleMeta();
  const onWorkspace = pathname === "/plan";

  function handleSelect(module: PlanningModule) {
    const ui = useKaiStore.getState();
    if (module === "map") {
      ui.setMobilePanel(null);
    } else {
      ui.setMobilePanel(onWorkspace && mobilePanel === module ? null : module);
    }
    if (!onWorkspace) router.push("/plan");
  }

  return (
    <nav
      aria-label="Planning modules"
      className="fixed bottom-0 inset-x-0 z-30 flex lg:hidden h-[var(--kai-mobile-nav-h)] items-center justify-around bg-navy-950/95 backdrop-blur border-t border-line pb-[env(safe-area-inset-bottom)]"
    >
      {PLANNING_MODULES.map((item) => {
        const active = onWorkspace && (item.id === "map" ? mobilePanel === null : mobilePanel === item.id);
        const { badge } = meta[item.id];
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleSelect(item.id)}
            aria-pressed={active}
            className="relative flex min-h-11 min-w-14 flex-col items-center justify-center gap-0.5 rounded-full px-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
          >
            <ModuleIcon name={item.icon} className={`size-[22px] ${active ? "text-lime" : "text-steel"}`} />
            <span className={`text-[11px] leading-tight ${active ? "text-lime font-semibold" : "text-steel font-medium"}`}>
              {item.navLabel ?? item.label}
            </span>
            {badge !== undefined && (
              <span className="absolute top-0 right-2.5 min-w-4 h-4 px-1 rounded-full bg-lime text-navy text-[10px] font-bold grid place-items-center">
                {badge}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
