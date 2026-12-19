// Turns an error from Supabase Auth into something safe to write to server logs:
// name / status / code / a sanitized message. Never emails, URLs (magic links carry
// tokens), JWTs, keys, cookies or authorization headers.

export type SafeError = { name: string; status: number | null; code: string | null; message: string };

const EMAIL = /[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+/g;
const URL_LIKE = /\b(?:https?|wss?):\/\/\S+/gi;
const BEARER = /\b(?:bearer|basic)\s+\S+/gi;
const JWT = /\beyJ[\w-]+\.[\w-]+\.[\w-]*/g;
const LONG_TOKEN = /\b[A-Za-z0-9_\-+/=]{24,}\b/g;
const ASSIGNED_SECRET = /\b\w*(?:apikey|api_key|token|secret|password|passwd|authorization|cookie|key|verifier)\w*\s*[:=]\s*\S+/gi;
// Links written without a scheme, e.g. "x.supabase.co/auth/v1/verify?token=…".
const BARE_LINK = /\b[\w-]+(?:\.[\w-]+)+\/\S*/g;

export function sanitizeMessage(raw: unknown, max = 200): string {
  const text = typeof raw === "string" ? raw : "";
  return text
    .replace(URL_LIKE, "[url]")
    .replace(BARE_LINK, "[url]")
    .replace(EMAIL, "[email]")
    .replace(BEARER, "[redacted]")
    .replace(JWT, "[redacted]")
    .replace(ASSIGNED_SECRET, "[redacted]")
    .replace(LONG_TOKEN, "[redacted]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

const IDENT = /^[\w.-]{1,60}$/;

export function toSafeError(error: unknown): SafeError {
  const e = (error ?? {}) as { name?: unknown; status?: unknown; code?: unknown; message?: unknown };
  return {
    name: typeof e.name === "string" && IDENT.test(e.name) ? e.name : "UnknownError",
    status: typeof e.status === "number" && Number.isInteger(e.status) ? e.status : null,
    code: typeof e.code === "string" && IDENT.test(e.code) ? e.code : null,
    message: sanitizeMessage(e.message),
  };
}

export function logSafeError(scope: string, error: unknown): void {
  console.error(`[${scope}]`, JSON.stringify(toSafeError(error)));
}
