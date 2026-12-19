import { getImageMap } from "@/lib/destination-images/repo";

// Public, read-only: destination id -> photograph. Edge-cached briefly so a change
// made in Developer Mode reaches visitors within about a minute, with no deploy.
export async function GET() {
  try {
    const images = await getImageMap();
    return Response.json(images, {
      headers: { "Cache-Control": "public, max-age=30, s-maxage=60, stale-while-revalidate=300" },
    });
  } catch {
    // Photos are decoration: never break the app because the image store is down.
    return Response.json({}, { headers: { "Cache-Control": "public, max-age=10, s-maxage=10" } });
  }
}
