import { NextResponse } from "next/server";
import { isAdminEmail } from "@/lib/admin/allowlist";
import { createSessionClient } from "@/lib/supabase/server";

// Magic-link landing: exchange the code for a session; refuse anyone not on the allowlist.
export async function GET(request: Request) {
  const { origin, searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  if (code) {
    const supabase = await createSessionClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && isAdminEmail(data.user?.email)) return NextResponse.redirect(`${origin}/admin/destinations`);
    await supabase.auth.signOut();
  }
  return NextResponse.redirect(`${origin}/admin/login?error=1`);
}
