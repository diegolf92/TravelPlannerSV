/** A destination photograph as the public app consumes it. */
export type DestinationImage = {
  /** Fully resolved https URL (Supabase public storage URL, or the external URL). */
  url: string;
  alt: string;
  source: string;
  photographer: string;
  license: string;
  /** ISO timestamp of the last change. */
  updatedAt: string;
};

/** destination id -> image. Destinations without a photo are simply absent. */
export type DestinationImageMap = Record<string, DestinationImage>;

/** Row of public.destination_images. */
export type DestinationImageRow = {
  destination_id: string;
  image_url: string | null;
  storage_path: string | null;
  alt_text: string;
  source: string;
  photographer: string;
  license: string;
  updated_at: string;
  updated_by?: string | null;
};

export const IMAGE_BUCKET = "destination-images";
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type AllowedImageType = (typeof ALLOWED_IMAGE_TYPES)[number];
