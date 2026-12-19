# KAI Developer Mode — destination photos

Owner-only admin at `/admin/destinations`. Photos are stored in Supabase (table + Storage), keyed by the
stable destination id from `lib/places/registry.ts` (`el-tunco`, `osm-node-…`). The catalog code is untouched;
destinations without a photo show a placeholder.

## One-time setup (needs you)
1. Create a project at https://supabase.com.
2. SQL Editor → run `supabase/migrations/0001_destination_images.sql` (table, RLS, `destination-images` bucket).
3. Authentication → URL Configuration: set **Site URL** to your production URL and add
   `https://<your-domain>/auth/callback` and `http://localhost:3000/auth/callback` to **Redirect URLs**.
   Authentication → Providers: Email enabled (magic link). Optionally disable public sign-ups.
4. Set the environment variables (local `.env.local`, and Vercel → Project → Settings → Environment Variables):

| Variable | Scope | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | public | Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | public | anon / publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | **server only** | never `NEXT_PUBLIC_`; used only after the owner check |
| `ADMIN_EMAILS` | server | your email(s), comma-separated |
| `IMAGE_EXTRA_HOSTS` | server, optional | extra approved https hosts (rendered unoptimized) |

5. Redeploy once so the variables apply (and `next.config.ts` picks up the Supabase image host).
6. Open `/admin/login`, enter your owner email, open the emailed link **in the same browser**.

## Using it
Search a destination → upload a JPEG/PNG/WebP (≤5 MB) or paste an https URL (Wikimedia Commons, Unsplash, or an
`IMAGE_EXTRA_HOSTS` host) → check the preview → fill alt text / photographer / source / license → Save.
Visitors see it within ~1 minute (edge cache), no deployment needed.

## Security model
- `proxy.ts` redirects `/admin/*` without a session; the page re-verifies server-side; **every** admin API route
  calls `requireAdminApi()` (Supabase `getUser()` + `ADMIN_EMAILS`) before reading or writing.
- RLS: public can only `select` image records; no write policies exist. Writes use the service-role key on the server.
- Login emails are only sent to `ADMIN_EMAILS`; the response is identical for others.
- Uploads go browser → Supabase via a one-time signed URL issued to the owner; the bucket enforces type and 5 MB.
