import { requireAdminApi } from "@/lib/admin/auth";
import { newStoragePath, validateUploadMeta } from "@/lib/destination-images/validate";
import { IMAGE_BUCKET } from "@/lib/destination-images/types";
import { findPlace } from "@/lib/places/registry";
import { createServiceClient } from "@/lib/supabase/server";

// Step 1 of an upload: the owner declares the file; the server validates it and
// hands back a one-time signed upload URL so the browser sends the bytes straight
// to Supabase Storage (avoids Vercel's 4.5 MB function body limit).
export async function POST(request: Request, ctx: RouteContext<"/api/admin/destinations/[id]/upload-url">) {
  const auth = await requireAdminApi();
  if (auth instanceof Response) return auth;
  const { id } = await ctx.params;
  if (!findPlace(id)) return Response.json({ error: "Unknown destination." }, { status: 404 });

  const body = (await request.json().catch(() => null)) as { contentType?: unknown; size?: unknown } | null;
  const meta = validateUploadMeta(body?.contentType, body?.size);
  if (!meta.ok) return Response.json({ error: meta.error }, { status: 400 });

  const path = newStoragePath(id, meta.value.contentType);
  const { data, error } = await createServiceClient().storage.from(IMAGE_BUCKET).createSignedUploadUrl(path);
  if (error || !data) return Response.json({ error: error?.message ?? "Could not start the upload." }, { status: 500 });
  return Response.json({ path, token: data.token });
}
