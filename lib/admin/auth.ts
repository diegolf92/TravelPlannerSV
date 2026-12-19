import "server-only";
import { redirect } from "next/navigation";
import { adminConfigured } from "@/lib/supabase/config";
import { createSessionClient } from "@/lib/supabase/server";
import { isAdminEmail } from "./allowlist";

/** The verified owner's email, or null. Always checks with Supabase (getUser), never trusts the cookie alone. */
export async function getAdminEmail(): Promise<string | null> {
  if (!adminConfigured()) return null;
  const supabase = await createSessionClient();
  const { data } = await supabase.auth.getUser();
  const email = data.user?.email;
  return isAdminEmail(email) ? email! : null;
}

/** For pages: redirect to the login unless the owner is signed in. */
export async function requireAdminPage(): Promise<string> {
  const email = await getAdminEmail();
  if (!email) redirect("/admin/login");
  return email;
}

/** For API routes: returns the owner email, or a ready 401/503 Response. Call on EVERY write. */
export async function requireAdminApi(): Promise<{ email: string } | Response> {
  if (!adminConfigured()) return Response.json({ error: "Developer Mode is not configured." }, { status: 503 });
  const email = await getAdminEmail();
  if (!email) return Response.json({ error: "Unauthorized." }, { status: 401 });
  return { email };
}
