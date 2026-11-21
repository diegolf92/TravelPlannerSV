import { ArrowRight } from "lucide-react";
import { destinations } from "@/lib/destinations";
import { DestinationCard } from "./destination-card";

export function DestinationGrid() {
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-navy">
            Inspiration for your trip
          </h2>
          <p className="text-sm text-navy/50">
            Popular destinations across El Salvador
          </p>
        </div>
        <button
          type="button"
          className="flex items-center gap-1 text-sm font-medium text-electric hover:underline"
        >
          See all
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.25} />
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {destinations.map((destination) => (
          <DestinationCard key={destination.id} destination={destination} />
        ))}
      </div>
    </section>
  );
}
