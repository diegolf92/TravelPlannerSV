import { isAdminEmail } from "@/lib/admin/allowlist";
import { adminConfigured } from "@/lib/supabase/config";
import { logAdminEnvDiagnostic } from "@/lib/supabase/diagnostics";
import { logSafeError } from "@/lib/supabase/safe-error";
import { createSessionClient } from "@/lib/supabase/server";

const GENERIC_FAILURE = () => Response.json({ error: "Could not send the link. Try again shortly." }, { status: 502 });

// Sends a magic link, but only to an allowlisted owner email. The response is
// identical for everyone else, so the allowlist cannot be probed.
export async function POST(request: Request) {
  if (!adminConfigured()) {
    logAdminEnvDiagnostic(); // TEMPORARY: names + true/false only, server logs only
    return Response.json({ error: "Developer Mode is not configured." }, { status: 503 });
  }
  const body = (await request.json().catch(() => null)) as { email?: unknown } | null;
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  if (email && isAdminEmail(email)) {
    try {
      const supabase = await createSessionClient();
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: `${new URL(request.url).origin}/auth/callback`, shouldCreateUser: true },
      });
      if (error) {
        // Supabase's reason (rate limit, redirect URL not allowed, SMTP...) stays in the server logs.
        logSafeError("kai-admin-login", error);
        return GENERIC_FAILURE();
      }
    } catch (error) {
      logSafeError("kai-admin-login", error);
      return GENERIC_FAILURE();
    }
  }
  return Response.json({ ok: true });
}
