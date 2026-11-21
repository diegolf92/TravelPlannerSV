"use client";

import Link from "next/link";
import { Heart, Route } from "lucide-react";
import { useKaiStore } from "@/lib/store";

type DestinationActionsProps = {
  destinationId: string;
  destinationName: string;
};

export function DestinationActions({
  destinationId,
  destinationName,
}: DestinationActionsProps) {
  const savedIds = useKaiStore((s) => s.savedIds);
  const toggleSaved = useKaiStore((s) => s.toggleSaved);
  const showToast = useKaiStore((s) => s.showToast);

  const isSaved = savedIds.includes(destinationId);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={() =>
          showToast(`Added ${destinationName} to "3 days of surf & volcanoes"`)
        }
        className="inline-flex items-center justify-center gap-2 rounded-full bg-lime text-navy font-semibold text-sm px-5 h-11 hover:bg-lime-hover active:scale-[0.97] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
      >
        <span>Add to trip</span>
      </button>

      <Link
        href="/trips/surf-and-volcanoes-3d"
        className="inline-flex items-center justify-center gap-2 rounded-full bg-blue text-white font-semibold text-sm px-5 h-11 hover:bg-blue-hover active:scale-[0.97] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
      >
        <Route className="size-4 text-white" strokeWidth={2} />
        <span>View itinerary</span>
      </Link>

      <button
        type="button"
        onClick={() => toggleSaved(destinationId)}
        aria-label={
          isSaved
            ? `Remove ${destinationName} from saved`
            : `Save ${destinationName}`
        }
        aria-pressed={isSaved}
        className="size-11 rounded-full border border-line bg-navy-800 text-pale hover:bg-navy-700 grid place-items-center active:scale-[0.97] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
      >
        <Heart
          className={`size-5 ${isSaved ? "text-lime fill-lime" : "text-steel"}`}
          strokeWidth={2}
        />
      </button>
    </div>
  );
}
