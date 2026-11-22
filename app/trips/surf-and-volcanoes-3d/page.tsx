import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TripDetailClient } from "@/components/trip/trip-detail-client";
import { TRIPS } from "@/lib/trips";

// Read-only sample itinerary linked from the home hero ("See sample itinerary").
// It renders static data from lib/trips.ts and never touches the persisted
// travel session (useTravelStore), so a user's real plan is left as-is.
const SAMPLE_TRIP_ID = "surf-and-volcanoes-3d";

export const metadata: Metadata = {
  title: "Sample itinerary: 3 days of surf & volcanoes — Kai",
};

export default function SampleTripPage() {
  const trip = TRIPS.find((t) => t.id === SAMPLE_TRIP_ID);
  if (!trip) notFound();

  return <TripDetailClient trip={trip} isSample />;
}
