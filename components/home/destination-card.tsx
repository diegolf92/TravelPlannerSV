import { Clock, Star } from "lucide-react";
import type { Destination } from "@/lib/destinations";

export function DestinationCard({ destination }: { destination: Destination }) {
  const { name, region, category, description, rating, duration, icon: Icon, gradient } =
    destination;

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-navy/10 bg-white transition-shadow hover:shadow-md">
      <div
        className={`relative flex h-32 items-end bg-gradient-to-br p-4 ${gradient}`}
      >
        <span className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-white/90 px-2 py-1 text-[11px] font-semibold text-navy backdrop-blur-sm">
          <Star className="h-3 w-3 fill-lime text-lime" />
          {rating.toFixed(1)}
        </span>
        <Icon className="h-9 w-9 text-white/90" strokeWidth={1.75} />
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-navy">{name}</h3>
        </div>
        <p className="text-xs font-medium text-navy/50">
          {region} · {category}
        </p>
        <p className="line-clamp-2 text-sm leading-relaxed text-navy/60">
          {description}
        </p>
        <div className="mt-1 flex items-center gap-1.5 text-xs font-medium text-navy/50">
          <Clock className="h-3.5 w-3.5" strokeWidth={2.25} />
          {duration}
        </div>
      </div>
    </article>
  );
}
