import { OPTIMIZED_HOSTS } from "./hosts";
import { ALLOWED_IMAGE_TYPES, IMAGE_BUCKET, MAX_IMAGE_BYTES } from "./types";

export type ImageMeta = { alt: string; source: string; photographer: string; license: string };

export type ImageInput =
  | ({ kind: "url"; url: string } & ImageMeta)
  | ({ kind: "upload"; storagePath: string } & ImageMeta);

export type Validated<T> = { ok: true; value: T } | { ok: false; error: string };

const MAX = { alt: 300, source: 300, photographer: 200, license: 200, url: 2000, id: 200 };

const PRIVATE_HOST =
  /^(localhost|.*\.local|.*\.internal|0\.0\.0\.0|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|\[?::1\]?$|\[?f[cd][0-9a-f]{2}:)/i;

/** An external image URL is acceptable when it is https, has no credentials, and is on an approved host. */
export function validateExternalUrl(raw: unknown, extraHosts: string[] = []): Validated<string> {
  if (typeof raw !== "string" || !raw.trim()) return { ok: false, error: "Enter an image URL." };
  if (raw.length > MAX.url) return { ok: false, error: "That URL is too long." };
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return { ok: false, error: "That is not a valid URL." };
  }
  if (url.protocol !== "https:") return { ok: false, error: "Only https:// image URLs are allowed." };
  if (url.username || url.password) return { ok: false, error: "URLs with credentials are not allowed." };
  const host = url.hostname.toLowerCase();
  if (PRIVATE_HOST.test(host) || /^\d+\.\d+\.\d+\.\d+$/.test(host)) {
    return { ok: false, error: "Private or numeric hosts are not allowed." };
  }
  const approved = [...OPTIMIZED_HOSTS, ...extraHosts];
  if (!approved.includes(host)) {
    return {
      ok: false,
      error: `Host "${host}" is not approved. Approved: ${approved.join(", ")}. Upload the file instead, or add the host to IMAGE_EXTRA_HOSTS.`,
    };
  }
  return { ok: true, value: url.toString() };
}

export function validateUploadMeta(contentType: unknown, size: unknown): Validated<{ contentType: string; size: number }> {
  if (typeof contentType !== "string" || !(ALLOWED_IMAGE_TYPES as readonly string[]).includes(contentType)) {
    return { ok: false, error: "Only JPEG, PNG or WebP images are allowed." };
  }
  if (typeof size !== "number" || !Number.isFinite(size) || size <= 0) {
    return { ok: false, error: "The file is empty." };
  }
  if (size > MAX_IMAGE_BYTES) {
    return { ok: false, error: `The file is larger than ${MAX_IMAGE_BYTES / 1024 / 1024} MB.` };
  }
  return { ok: true, value: { contentType, size } };
}

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/** A fresh object path under the destination's folder; unique so replacements bust CDN caches. */
export function newStoragePath(destinationId: string, contentType: string, now = Date.now()): string {
  return `${destinationId}/${now}-${Math.random().toString(36).slice(2, 8)}.${EXT[contentType] ?? "jpg"}`;
}

/** A storage path is only acceptable inside the destination's own folder. */
export function isOwnStoragePath(destinationId: string, path: unknown): path is string {
  return (
    typeof path === "string" &&
    path.startsWith(`${destinationId}/`) &&
    !path.includes("..") &&
    /^[\w.-]+\/[\w.-]+$/.test(path)
  );
}

function text(value: unknown, max: number, label: string): Validated<string> {
  if (value === undefined || value === null) return { ok: true, value: "" };
  if (typeof value !== "string") return { ok: false, error: `${label} must be text.` };
  const v = value.trim();
  if (v.length > max) return { ok: false, error: `${label} must be at most ${max} characters.` };
  return { ok: true, value: v };
}

/** Validates the JSON body of a save request. */
export function validateSaveBody(
  destinationId: string,
  body: unknown,
  extraHosts: string[] = [],
): Validated<ImageInput> {
  if (!body || typeof body !== "object") return { ok: false, error: "Invalid request." };
  if (!destinationId || destinationId.length > MAX.id) return { ok: false, error: "Invalid destination id." };
  const b = body as Record<string, unknown>;
  const meta: Partial<ImageMeta> = {};
  for (const [key, max, label] of [
    ["alt", MAX.alt, "Alt text"],
    ["source", MAX.source, "Source"],
    ["photographer", MAX.photographer, "Photographer"],
    ["license", MAX.license, "License"],
  ] as const) {
    const r = text(b[key], max, label);
    if (!r.ok) return r;
    meta[key] = r.value;
  }
  const m = meta as ImageMeta;
  if (b.kind === "url") {
    const u = validateExternalUrl(b.url, extraHosts);
    return u.ok ? { ok: true, value: { kind: "url", url: u.value, ...m } } : u;
  }
  if (b.kind === "upload") {
    if (!isOwnStoragePath(destinationId, b.storagePath)) return { ok: false, error: "Invalid upload path." };
    return { ok: true, value: { kind: "upload", storagePath: b.storagePath, ...m } };
  }
  return { ok: false, error: "Unknown image kind." };
}

export { IMAGE_BUCKET };
