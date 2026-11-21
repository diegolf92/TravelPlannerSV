import { Compass } from "lucide-react";

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-electric text-white">
        <Compass className="h-5 w-5" strokeWidth={2.25} />
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="text-lg font-semibold tracking-tight text-navy">KAI</span>
          <span className="text-[11px] font-medium text-navy/50">
            Travel Planner
          </span>
        </span>
      )}
    </div>
  );
}
