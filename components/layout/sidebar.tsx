"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Route } from "lucide-react";
import { PLANNING_MODULES, SAMPLE_ITINERARY_HREF } from "@/lib/nav-items";
import type { PlanningModule } from "@/lib/planning-state";
import { useKaiStore } from "@/lib/store";
import { Logo } from "@/components/layout/logo";
import { ModuleIcon } from "@/components/layout/module-icon";
import { useModuleMeta } from "@/components/layout/use-module-meta";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime";

/**
 * Desktop rail. Chat, Suggestions and Itinerary toggle their panels over the
 * map (several can be open); Map minimizes every panel and frames the plan.
 */
export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const openPanels = useKaiStore((s) => s.openPanels);
  const meta = useModuleMeta();
  const onWorkspace = pathname === "/";
  const onSample = pathname.startsWith("/trips/");

  function handleSelect(module: PlanningModule) {
    const ui = useKaiStore.getState();
    if (!onWorkspace) {
      if (module !== "map") ui.openPanel(module);
      router.push("/");
      return;
    }
    if (module === "map") {
      ui.closeAllPanels();
      ui.requestFit();
    } else {
      ui.togglePanel(module);
    }
  }

  return (
    <aside className="hidden lg:flex lg:w-[84px] lg:shrink-0 lg:flex-col lg:items-center lg:justify-between lg:bg-navy-950 lg:border-r lg:border-line lg:h-screen lg:sticky lg:top-0 lg:py-4">
      <div className="flex w-full flex-col items-center gap-6">
        <Link href="/" aria-label="Kai — planning workspace" className={`rounded-xl ${focusRing}`}>
          <Logo variant="compact" className="h-9" />
        </Link>

        <nav aria-label="Planning modules" className="flex w-full flex-col gap-1.5 px-2">
          {PLANNING_MODULES.map((item) => {
            const active =
              onWorkspace &&
              (item.id === "map" ? openPanels.length === 0 : openPanels.includes(item.id));
            const { status, badge } = meta[item.id];
            const label =
              item.id === "map"
                ? "Map — show the full map"
                : `${item.label} — ${active ? "minimize" : "open"} (${status})`;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-pressed={active}
                aria-label={label}
                title={label}
                className={`relative flex flex-col items-center gap-1 rounded-[16px] py-2.5 transition-colors duration-150 ${focusRing} ${
                  active ? "bg-lime text-navy" : "text-steel hover:bg-navy-800 hover:text-pale"
                }`}
              >
                <ModuleIcon name={item.icon} className={`size-5 ${active ? "text-navy" : "text-steel"}`} />
                <span className="text-[11px] font-semibold leading-none tracking-tight">{item.navLabel ?? item.label}</span>
                {badge !== undefined && (
                  <span
                    className={`absolute right-1.5 top-1 min-w-5 h-5 px-1.5 rounded-full grid place-items-center text-[11px] font-bold ${
                      active ? "bg-navy text-lime" : "bg-lime text-navy"
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <Link
        href={SAMPLE_ITINERARY_HREF}
        aria-current={onSample ? "page" : undefined}
        title="Sample itinerary"
        className={`mx-2 flex flex-col items-center gap-1 rounded-[16px] px-2 py-2.5 text-[11px] font-semibold leading-none transition-colors duration-150 ${focusRing} ${
          onSample ? "bg-navy-800 text-pale" : "text-steel hover:bg-navy-800 hover:text-pale"
        }`}
      >
        <Route className="size-5" strokeWidth={2} />
        Sample
      </Link>
    </aside>
  );
}
