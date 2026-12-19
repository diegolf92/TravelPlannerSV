import { createSessionClient } from "@/lib/supabase/server";

export async function POST() {
  await (await createSessionClient()).auth.signOut();
  return Response.json({ ok: true });
}
