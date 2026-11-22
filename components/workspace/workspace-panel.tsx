"use client";

import type { ReactNode } from "react";
import { ChevronDown, ChevronUp, Minus, X } from "lucide-react";
import { PLANNING_MODULES } from "@/lib/nav-items";
import { useKaiStore, type PanelId } from "@/lib/store";
import { ModuleIcon } from "@/components/layout/module-icon";
import { useModuleMeta } from "@/components/layout/use-module-meta";

type WorkspacePanelProps = {
  panel: PanelId;
  children: ReactNode;
  /** False when the content manages its own scrolling (the chat). */
  scrollBody?: boolean;
};

const headerButton =
  "size-9 rounded-full grid place-items-center text-steel hover:bg-navy-700 hover:text-pale shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime";

/**
 * Frame for a module floating over the map. On desktop it can be minimized
 * back to the rail; on small screens it's a sheet that can be expanded or
 * closed to return to the map.
 */
export function WorkspacePanel({ panel, children, scrollBody = true }: WorkspacePanelProps) {
  const item = PLANNING_MODULES.find((m) => m.id === panel)!;
  const { status } = useModuleMeta()[panel];
  const closePanel = useKaiStore((s) => s.closePanel);
  const setMobilePanel = useKaiStore((s) => s.setMobilePanel);
  const expanded = useKaiStore((s) => s.mobileSheetExpanded);
  const setExpanded = useKaiStore((s) => s.setMobileSheetExpanded);

  return (
    <div className="flex h-full w-full min-h-0 flex-col overflow-hidden rounded-[22px] border border-line bg-navy/95 backdrop-blur-md shadow-2xl">
      <div className="relative flex items-center gap-3 border-b border-line pl-4 pr-2 h-14 shrink-0">
        <span aria-hidden="true" className="lg:hidden absolute left-1/2 top-1.5 -translate-x-1/2 h-1 w-9 rounded-full bg-line" />
        <span className="size-8 rounded-full bg-navy-800 border border-line grid place-items-center shrink-0">
          <ModuleIcon name={item.icon} className="size-4 text-lime" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id={`panel-${panel}-title`} className="font-display text-[15px] font-semibold leading-tight text-pale">
            {item.label}
          </h2>
          <p className="truncate text-xs text-muted">{status}</p>
        </div>

        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          aria-label={expanded ? `Shrink ${item.label}` : `Expand ${item.label}`}
          className={`lg:hidden ${headerButton}`}
        >
          {expanded ? <ChevronDown className="size-5" strokeWidth={2.25} /> : <ChevronUp className="size-5" strokeWidth={2.25} />}
        </button>
        <button
          type="button"
          onClick={() => setMobilePanel(null)}
          aria-label={`Close ${item.label} and show the map`}
          className={`lg:hidden ${headerButton}`}
        >
          <X className="size-5" strokeWidth={2.25} />
        </button>
        <button
          type="button"
          onClick={() => closePanel(panel)}
          aria-label={`Minimize ${item.label}`}
          title="Minimize"
          className={`hidden lg:grid ${headerButton}`}
        >
          <Minus className="size-5" strokeWidth={2.25} />
        </button>
      </div>

      <div
        className={
          scrollBody
            ? "@container flex-1 min-h-0 overflow-y-auto overscroll-contain p-4"
            : "flex-1 min-h-0 flex flex-col"
        }
      >
        {children}
      </div>
    </div>
  );
}
