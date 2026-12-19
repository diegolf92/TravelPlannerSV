import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/server";
import { IMAGE_BUCKET, type DestinationImageMap, type DestinationImageRow } from "./types";

export const IMAGES_TAG = "destination-images";

export function publicUrlFor(row: Pick<DestinationImageRow, "image_url" | "storage_path">): string | null {
  if (row.image_url) return row.image_url;
  if (row.storage_path) {
    return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${IMAGE_BUCKET}/${row.storage_path}`;
  }
  return null;
}

export function rowsToMap(rows: DestinationImageRow[]): DestinationImageMap {
  const map: DestinationImageMap = {};
  for (const row of rows) {
    const url = publicUrlFor(row);
    if (!url) continue;
    map[row.destination_id] = {
      url,
      alt: row.alt_text,
      source: row.source,
      photographer: row.photographer,
      license: row.license,
      updatedAt: row.updated_at,
    };
  }
  return map;
}

/** All assigned photographs. Cached on the server until an admin write revalidates IMAGES_TAG. */
export async function getImageMap(): Promise<DestinationImageMap> {
  "use cache";
  cacheTag(IMAGES_TAG);
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return {};
  const { data, error } = await createPublicClient().from("destination_images").select("destination_id, image_url, storage_path, alt_text, source, photographer, license, updated_at");
  if (error) throw new Error(`destination_images: ${error.message}`);
  return rowsToMap((data ?? []) as DestinationImageRow[]);
}
