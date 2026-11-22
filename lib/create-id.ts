// Unique IDs for client-side records (chat messages, etc.).
//
// `crypto.randomUUID()` is only exposed in secure contexts (HTTPS or
// localhost). Opening the dev server from a phone over the LAN
// (http://<pc-ip>:3000) is not a secure context, so it's undefined there.
// `crypto.getRandomValues()` is available in insecure contexts too, so it's
// used to build an RFC 4122 v4 UUID when randomUUID is missing.

type CryptoLike = {
  randomUUID?: () => string;
  getRandomValues?: (array: Uint8Array) => Uint8Array;
};

function uuidFromBytes(bytes: Uint8Array): string {
  bytes[6] = (bytes[6] & 0x0f) | 0x40; // version 4
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // RFC 4122 variant
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

let fallbackCounter = 0;

/** Returns a random UUID, without requiring a secure context. */
export function createId(cryptoImpl: CryptoLike | undefined = globalThis.crypto): string {
  if (typeof cryptoImpl?.randomUUID === "function") {
    return cryptoImpl.randomUUID();
  }
  if (typeof cryptoImpl?.getRandomValues === "function") {
    return uuidFromBytes(cryptoImpl.getRandomValues(new Uint8Array(16)));
  }
  // Last resort for environments without Web Crypto: not cryptographically
  // random, but unique within the session — a 48-bit millisecond timestamp
  // (bytes 0–5) plus a 24-bit counter (bytes 9–11), placed where the UUID
  // version/variant bits (bytes 6 and 8) don't overwrite them. The remaining
  // bytes are Math.random() filler.
  fallbackCounter = (fallbackCounter + 1) % 0x1000000;
  const bytes = new Uint8Array(16);
  for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
  const now = Date.now();
  for (let i = 0; i < 6; i++) bytes[i] = Math.floor(now / 2 ** (8 * (5 - i))) % 256;
  bytes[9] = (fallbackCounter >> 16) & 0xff;
  bytes[10] = (fallbackCounter >> 8) & 0xff;
  bytes[11] = fallbackCounter & 0xff;
  return uuidFromBytes(bytes);
}
