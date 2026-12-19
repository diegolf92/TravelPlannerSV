import { requireAdminApi } from "@/lib/admin/auth";
import { rowsToMap } from "@/lib/destination-images/repo";
import type { DestinationImageRow } from "@/lib/destination-images/types";
import { getAllPlaces } from "@/lib/places/registry";
import { createServiceClient } from "@/lib/supabase/server";

const PAGE_SIZE = 24;
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// Owner-only catalog listing: search, filter and paginate on the server so the
// browser only ever loads one page of thumbnails.
export async function GET(request: Request) {
  const auth = await requireAdminApi();
  if (auth instanceof Response) return auth;

  const params = new URL(request.url).searchParams;
  const q = norm(params.get("q") ?? "").trim();
  const filter = params.get("filter") ?? "all";
  const page = Math.max(1, Number(params.get("page")) || 1);

  const { data, error } = await createServiceClient().from("destination_images").select("*");
  if (error) return Response.json({ error: error.message }, { status: 500 });
  const rows = (data ?? []) as DestinationImageRow[];
  const images = rowsToMap(rows);
  const rawById = new Map(rows.map((r) => [r.destination_id, r]));

  const all = getAllPlaces().map((p) => ({
    id: p.id,
    name: p.name,
    location: p.location,
    department: p.department ?? p.location,
    provenance: p.provenance ?? "curated",
    kind: p.kind ?? null,
    description: p.description,
    image: images[p.id] ?? null,
    // Lets the editor re-save metadata without re-uploading.
    storagePath: rawById.get(p.id)?.storage_path ?? null,
  }));
  const filtered = all.filter((p) => {
    if (filter === "with" && !p.image) return false;
    if (filter === "without" && p.image) return false;
    return !q || norm(`${p.name} ${p.department} ${p.location}`).includes(q);
  });
  const start = (page - 1) * PAGE_SIZE;
  return Response.json({
    items: filtered.slice(start, start + PAGE_SIZE),
    total: filtered.length,
    page,
    pageSize: PAGE_SIZE,
    counts: { all: all.length, with: all.filter((p) => p.image).length },
  });
}
