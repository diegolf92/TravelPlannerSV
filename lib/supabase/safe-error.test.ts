import assert from "node:assert/strict";
import { test } from "node:test";
import { sanitizeMessage, toSafeError } from "./safe-error";

test("keeps name, status and code from a Supabase auth error", () => {
  const err = Object.assign(new Error("email rate limit exceeded"), { name: "AuthApiError", status: 429, code: "over_email_send_rate_limit" });
  assert.deepEqual(toSafeError(err), {
    name: "AuthApiError",
    status: 429,
    code: "over_email_send_rate_limit",
    message: "email rate limit exceeded",
  });
});

test("redacts emails, links, JWTs, keys and headers from messages", () => {
  const jwt = "eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoiYW5vbiJ9.c2lnbmF0dXJl";
  const msg = `failed for owner@example.com via https://x.supabase.co/auth/v1/verify?token=abc123 apikey=sb_secret_123 Authorization: Bearer ${jwt} ${"A".repeat(40)}`;
  const out = sanitizeMessage(msg);
  for (const leak of ["owner@example.com", "supabase.co", "abc123", "sb_secret_123", jwt, "AAAAAAAAAAAAAAAAAAAAAAAA"]) {
    assert.ok(!out.includes(leak), `leaked: ${leak}`);
  }
  assert.ok(out.includes("failed for"));
});

test("tolerates non-error values and hostile fields", () => {
  assert.deepEqual(toSafeError(undefined), { name: "UnknownError", status: null, code: null, message: "" });
  assert.deepEqual(toSafeError("boom"), { name: "UnknownError", status: null, code: null, message: "" });
  const r = toSafeError({ name: "has spaces & <junk>", status: "500", code: { a: 1 }, message: "x".repeat(500) });
  assert.equal(r.name, "UnknownError");
  assert.equal(r.status, null);
  assert.equal(r.code, null);
  assert.ok(r.message.length <= 200);
});

test("redacts scheme-less links, *_hash/*_token fields and cookies", () => {
  const out = [
    sanitizeMessage("POST x.supabase.co/auth/v1/otp?apikey=sb_publishable_abc failed"),
    sanitizeMessage("token_hash: abc123 expired"),
    sanitizeMessage("Cookie: sb-abc-auth-token=base64-eyJhY2Nlc3MiOiJ4In0 expired"),
    sanitizeMessage("code_verifier=short1 mismatch"),
  ].join(" | ");
  for (const leak of ["supabase.co", "sb_publishable_abc", "abc123", "base64-eyJ", "short1"]) {
    assert.ok(!out.includes(leak), `leaked: ${leak}`);
  }
});
