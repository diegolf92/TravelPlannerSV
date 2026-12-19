"use client";

import Image from "next/image";
import { ImageOff, MapPin } from "lucide-react";
import { useState } from "react";
import { useDestinationImage } from "@/lib/destination-images/client";
import { isOptimizedImageUrl } from "@/lib/destination-images/hosts";
import type { DestinationImage } from "@/lib/destination-images/types";

type Props = {
  destinationId: string;
  name: string;
  /** Tailwind classes for the frame (size, rounding). */
  className?: string;
  sizes?: string;
  /** Show the attribution line under the photo. */
  showCredit?: boolean;
  /** Preview mode (admin): render this image instead of the saved one (null = fallback). */
  override?: Pick<DestinationImage, "url" | "alt"> | null;
};

export function creditLine(image: Pick<DestinationImage, "photographer" | "source" | "license">): string {
  return [image.photographer && `Photo: ${image.photographer}`, image.source, image.license].filter(Boolean).join(" · ");
}

/** Placeholder for destinations without a verified photograph. */
export function PhotoFallback({ name }: { name: string }) {
  return (
    <div
      role="img"
      aria-label={`No photo yet for ${name}`}
      className="flex h-full w-full flex-col items-center justify-center gap-1 bg-gradient-to-br from-navy-700 to-navy-950 text-muted"
    >
      <MapPin className="size-5 text-lime/60" strokeWidth={1.75} aria-hidden="true" />
      <span className="px-2 text-center text-[10px] font-medium leading-3">Photo coming soon</span>
    </div>
  );
}

/**
 * The one place a destination's photograph is rendered. Allowlisted hosts and our own
 * storage go through next/image (resized, cached); any other approved host renders as a
 * lazy, referrer-less <img>. Missing or broken photos fall back to the placeholder.
 */
export function DestinationPhoto({
  destinationId,
  name,
  className = "h-36 w-full",
  sizes = "(max-width: 640px) 100vw, 400px",
  showCredit,
  override,
}: Props) {
  const saved = useDestinationImage(destinationId);
  const image = override === undefined ? saved : (override ?? undefined);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const broken = image !== undefined && failedUrl === image.url;
  const credit = saved && override === undefined ? creditLine(saved) : "";

  return (
    <figure className="m-0">
      <div className={`relative overflow-hidden rounded-[14px] bg-navy-950 ${className}`}>
        {image && !broken ? (
          isOptimizedImageUrl(image.url) ? (
            <Image
              src={image.url}
              alt={image.alt || name}
              fill
              sizes={sizes}
              className="object-cover"
              onError={() => setFailedUrl(image.url)}
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- unoptimized by design for non-allowlisted hosts and blob previews
            <img
              src={image.url}
              alt={image.alt || name}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover"
              onError={() => setFailedUrl(image.url)}
            />
          )
        ) : broken ? (
          <div className="flex h-full w-full items-center justify-center bg-navy-950 text-muted">
            <ImageOff className="size-5" aria-label="Photo unavailable" />
          </div>
        ) : (
          <PhotoFallback name={name} />
        )}
      </div>
      {showCredit && credit && <figcaption className="mt-1 text-[10px] leading-3 text-muted">{credit}</figcaption>}
    </figure>
  );
}
