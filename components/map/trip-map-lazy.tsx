"use client";

import dynamic from "next/dynamic";
import type { TripMapStop } from "@/components/map/trip-map";

export type { TripMapStop };

const DynamicTripMap = dynamic(() => import("@/components/map/trip-map"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full min-h-[260px] rounded-[20px] bg-navy-800 border border-line flex items-center justify-center p-6 text-center">
      <p className="text-xs font-medium text-muted">Loading El Salvador map…</p>
    </div>
  ),
});

type TripMapLazyProps = {
  stops: TripMapStop[];
  selectedStopId?: string;
  onSelectStop?: (stopId: string) => void;
  className?: string;
};

export function TripMapLazy(props: TripMapLazyProps) {
  return <DynamicTripMap {...props} />;
}
