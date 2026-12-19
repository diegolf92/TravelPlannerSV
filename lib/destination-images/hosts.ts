// Which image hosts KAI renders through next/image (optimized, resized, cached by
// Vercel) and which it renders as a plain, referrer-less <img>. Shared by the
// server (what URLs the owner may assign) and the client (how to render them).

/** Hosts optimized by next/image. Keep in sync with `images.remotePatterns` in next.config.ts. */
export const OPTIMIZED_HOSTS = ["upload.wikimedia.org", "images.unsplash.com"] as const;

export function supabaseHost(): string | undefined {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) return undefined;
  try {
    return new URL(url).hostname;
  } catch {
    return undefined;
  }
}

export function isOptimizedImageUrl(src: string): boolean {
  try {
    const { protocol, hostname } = new URL(src);
    if (protocol !== "https:") return false;
    return (OPTIMIZED_HOSTS as readonly string[]).includes(hostname) || hostname === supabaseHost();
  } catch {
    return false;
  }
}

/** Extra approved hosts from IMAGE_EXTRA_HOSTS (server side only). */
export function extraHostsFromEnv(value = process.env.IMAGE_EXTRA_HOSTS): string[] {
  return (value ?? "")
    .split(",")
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);
}
