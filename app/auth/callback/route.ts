import { NextResponse } from "next/server";
import { isAdminEmail } from "@/lib/admin/allowlist";
import { createSessionClient } from "@/lib/supabase/server";

// Magic-link landing. Two ways in, both ending in the same owner check:
//  - ?code=...                 emailed link (PKCE), exchanged for a session
//  - ?token_hash=...&type=...  one-time link made by scripts/admin-login-link.mjs (no email sent)
// Anyone not on ADMIN_EMAILS is signed out and refused.
export async function GET(request: Request) {
  const { origin, searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");

  if (code || tokenHash) {
    const supabase = await createSessionClient();
    let email: string | null | undefined;
    let failed = false;
    if (code) {
      const { data, error } = await supabase.auth.exchangeCodeForSession(code);
      failed = Boolean(error);
      email = data.user?.email;
    } else if (tokenHash && (type === "magiclink" || type === "email")) {
      const { data, error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
      failed = Boolean(error);
      email = data.user?.email;
    } else {
      failed = true;
    }
    if (!failed && isAdminEmail(email)) return NextResponse.redirect(`${origin}/admin/destinations`);
    await supabase.auth.signOut();
  }
  return NextResponse.redirect(`${origin}/admin/login?error=1`);
}
