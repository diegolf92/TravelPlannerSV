"use client";

import Image from "next/image";
import Link from "next/link";
import {
  Coffee,
  Heart,
  Landmark,
  Mountain,
  Star,
  Sunrise,
  Waves,
} from "lucide-react";
import type { Destination, DestinationIconName } from "@/lib/destinations";
import { LocalPickBadge } from "@/components/ui/local-pick-badge";
import { useKaiStore } from "@/lib/store";

function DestinationFallbackIcon({ name }: { name: DestinationIconName }) {
  const cls = "size-11 text-lime/90";
  switch (name) {
    case "Waves":
      return <Waves className={cls} strokeWidth={2} />;
    case "Mountain":
      return <Mountain className={cls} strokeWidth={2} />;
    case "Landmark":
      return <Landmark className={cls} strokeWidth={2} />;
    case "Coffee":
      return <Coffee className={cls} strokeWidth={2} />;
    case "Sunrise":
      return <Sunrise className={cls} strokeWidth={2} />;
  }
}

type DestinationCardProps = {
  destination: Destination;
  variant?: "default" | "featured" | "compact";
};

export function DestinationCard({
  destination,
  variant = "default",
}: DestinationCardProps) {
  const savedIds = useKaiStore((s) => s.savedIds);
  const toggleSaved = useKaiStore((s) => s.toggleSaved);
  const isSaved = savedIds.includes(destination.id);

  const isFeatured = variant === "featured";
  const isCompact = variant === "compact";

  return (
    <article
      className={`group relative flex flex-col rounded-[20px] bg-navy-800 border border-line overflow-hidden transition-all duration-150 ease-[var(--ease-kai)] hover:bg-navy-700 hover:-translate-y-0.5 ${
        isFeatured ? "sm:col-span-2" : ""
      }`}
    >
      <div
        className={`relative w-full overflow-hidden bg-brand-deep ${
          isFeatured
            ? "aspect-[16/9] max-h-72"
            : isCompact
              ? "aspect-[16/10]"
              : "aspect-[4/3]"
        }`}
      >
        {destination.image ? (
          <Image
            src={destination.image}
            alt={destination.name}
            fill
            className="object-cover"
          />
        ) : (
          <div className="w-full h-full bg-brand-deep flex items-center justify-center">
            <DestinationFallbackIcon name={destination.iconName} />
          </div>
        )}

        <div className="photo-overlay pointer-events-none absolute inset-0" />

        <div className="pointer-events-none absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
          <div>
            {destination.localPick && <LocalPickBadge />}
          </div>

          <span className="inline-flex items-center gap-1 rounded-full bg-navy-950/85 border border-line px-2.5 h-6 text-xs font-semibold text-pale">
            <Star
              className="size-3.5 text-lime fill-lime shrink-0"
              strokeWidth={2}
            />
            <span>{destination.rating.toFixed(1)}</span>
          </span>
        </div>

        <Link
          href={`/destinations/${destination.id}`}
          aria-label={`View ${destination.name}`}
          className="absolute inset-0 z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-lime"
        />
      </div>

      <div
        className={`flex-1 flex flex-col justify-between gap-2.5 ${
          isCompact ? "p-3.5" : "p-4 md:p-5"
        }`}
      >
        <div className="flex flex-col gap-1">
          <div className="flex items-start justify-between gap-2">
            <h3
              className={`font-display font-semibold text-pale leading-snug ${
                isFeatured ? "text-lg md:text-xl" : "text-[17px]"
              }`}
            >
              <Link
                href={`/destinations/${destination.id}`}
                className="relative z-10 hover:text-lime transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime rounded-sm"
              >
                {destination.name}
              </Link>
            </h3>

            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                toggleSaved(destination.id);
              }}
              aria-label={
                isSaved
                  ? `Remove ${destination.name} from saved`
                  : `Save ${destination.name}`
              }
              aria-pressed={isSaved}
              className="relative z-20 size-10 -mr-2 -mt-2 rounded-full grid place-items-center text-steel hover:bg-navy-700 hover:text-pale active:scale-[0.97] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime shrink-0"
            >
              <Heart
                className={`size-[18px] ${
                  isSaved ? "text-lime fill-lime" : "text-steel"
                }`}
                strokeWidth={2}
              />
            </button>
          </div>

          <p className="text-[13px] font-medium text-muted">
            {destination.region}
          </p>

          <p
            className={`text-[13px] leading-5 text-steel ${
              isCompact ? "line-clamp-2" : "line-clamp-2"
            }`}
          >
            {destination.summary}
          </p>

          {isFeatured && destination.localPick && (
            <p className="mt-1 text-[13px] italic text-pale/90 border-l-2 border-lime pl-3">
              “{destination.localPick.quote}” — {destination.localPick.name}
            </p>
          )}
        </div>

        <div className="pt-1 flex items-center justify-between text-xs font-medium text-muted">
          <span>{destination.duration}</span>
          {destination.localPick && !isFeatured && (
            <span className="text-steel truncate max-w-[60%]">
              Picked by {destination.localPick.name.split(" ")[0]}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
