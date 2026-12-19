// Creates a one-time Developer Mode sign-in link WITHOUT sending any email
// (useful when Supabase's email rate limit is exhausted).
//
//   node scripts/admin-login-link.mjs <site-base-url> [email]
//   e.g. node scripts/admin-login-link.mjs https://your-preview.vercel.app
//
// Reads NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and ADMIN_EMAILS from
// .env.local. The service-role key is only used locally and is never printed.
// The printed link is a credential: open it yourself, don't share or commit it.
// It is single-use and expires in about an hour.
import { createClient } from "@supabase/supabase-js";

try {
  process.loadEnvFile(".env.local");
} catch {
  console.error("Could not read .env.local in the current folder.");
  process.exit(1);
}

const base = process.argv[2];
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const owners = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
const email = (process.argv[3] ?? owners[0] ?? "").toLowerCase();

if (!base || !/^https?:\/\//.test(base)) {
  console.error("Usage: node scripts/admin-login-link.mjs <site-base-url> [email]");
  process.exit(1);
}
if (!url || !key) {
  console.error("NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing in .env.local.");
  process.exit(1);
}
if (!email || !owners.includes(email)) {
  console.error("That email is not in ADMIN_EMAILS.");
  process.exit(1);
}

const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

async function generate() {
  return admin.auth.admin.generateLink({ type: "magiclink", email });
}

let { data, error } = await generate();
if (error) {
  // First time: the owner user may not exist yet. Create it (confirmed, no email), then retry.
  const created = await admin.auth.admin.createUser({ email, email_confirm: true });
  if (created.error && !/already/i.test(created.error.message)) {
    console.error(`Could not create the user: ${created.error.status ?? ""} ${created.error.code ?? ""}`);
    process.exit(1);
  }
  ({ data, error } = await generate());
}
const hashed = data?.properties?.hashed_token;
if (error || !hashed) {
  console.error(`Could not generate a link: ${error?.status ?? ""} ${error?.code ?? ""}`);
  process.exit(1);
}

const link = `${base.replace(/\/+$/, "")}/auth/callback?token_hash=${encodeURIComponent(hashed)}&type=magiclink`;
console.log("\nOpen this link in your browser (single use, ~1 hour):\n");
console.log(link + "\n");
