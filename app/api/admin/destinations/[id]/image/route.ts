import { revalidateTag } from "next/cache";
import { requireAdminApi } from "@/lib/admin/auth";
import { IMAGES_TAG, rowsToMap } from "@/lib/destination-images/repo";
import { ALLOWED_IMAGE_TYPES, IMAGE_BUCKET, MAX_IMAGE_BYTES, type DestinationImageRow } from "@/lib/destination-images/types";
import { extraHostsFromEnv } from "@/lib/destination-images/hosts";
import { validateSaveBody } from "@/lib/destination-images/validate";
import { findPlace } from "@/lib/places/registry";
import { createServiceClient } from "@/lib/supabase/server";

type Ctx = RouteContext<"/api/admin/destinations/[id]/image">;

/** Deletes an uploaded object, ignoring failures (the DB record is the source of truth). */
async function removeObject(path: string | null | undefined) {
  if (path) await createServiceClient().storage.from(IMAGE_BUCKET).remove([path]);
}

// Create or replace the destination's photograph record.
export async function PUT(request: Request, ctx: Ctx) {
  const auth = await requireAdminApi();
  if (auth instanceof Response) return auth;
  const { id } = await ctx.params;
  if (!findPlace(id)) return Response.json({ error: "Unknown destination." }, { status: 404 });

  const parsed = validateSaveBody(id, await request.json().catch(() => null), extraHostsFromEnv());
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
  const input = parsed.value;
  const db = createServiceClient();

  if (input.kind === "upload") {
    // Confirm the object really exists, and is an allowed image within the size limit.
    const folder = input.storagePath.split("/")[0];
    const name = input.storagePath.split("/")[1];
    const { data: files } = await db.storage.from(IMAGE_BUCKET).list(folder, { search: name });
    const file = files?.find((f) => f.name === name);
    const size = Number(file?.metadata?.size);
    const type = String(file?.metadata?.mimetype ?? "");
    if (!file) return Response.json({ error: "Uploaded file not found. Upload it again." }, { status: 400 });
    if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(type) || size > MAX_IMAGE_BYTES) {
      await removeObject(input.storagePath);
      return Response.json({ error: "Uploaded file is not an allowed image." }, { status: 400 });
    }
  }

  const { data: previous } = await db.from("destination_images").select("storage_path").eq("destination_id", id).maybeSingle();
  const row = {
    destination_id: id,
    image_url: input.kind === "url" ? input.url : null,
    storage_path: input.kind === "upload" ? input.storagePath : null,
    alt_text: input.alt,
    source: input.source,
    photographer: input.photographer,
    license: input.license,
    updated_at: new Date().toISOString(),
    updated_by: auth.email,
  };
  const { data, error } = await db.from("destination_images").upsert(row).select("*").single();
  if (error) return Response.json({ error: error.message }, { status: 500 });

  // The replaced upload (if any) is no longer referenced.
  if (previous?.storage_path && previous.storage_path !== row.storage_path) await removeObject(previous.storage_path);
  revalidateTag(IMAGES_TAG, "max");
  return Response.json({ image: rowsToMap([data as DestinationImageRow])[id] });
}

// Remove the photograph: the destination falls back to the placeholder.
export async function DELETE(_request: Request, ctx: Ctx) {
  const auth = await requireAdminApi();
  if (auth instanceof Response) return auth;
  const { id } = await ctx.params;
  const db = createServiceClient();
  const { data: previous } = await db.from("destination_images").select("storage_path").eq("destination_id", id).maybeSingle();
  const { error } = await db.from("destination_images").delete().eq("destination_id", id);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  await removeObject(previous?.storage_path);
  revalidateTag(IMAGES_TAG, "max");
  return Response.json({ ok: true });
}
