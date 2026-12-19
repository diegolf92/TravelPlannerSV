import assert from "node:assert/strict";
import { test } from "node:test";
import { isAdminEmail, parseAdminEmails } from "../admin/allowlist";
import { isOptimizedImageUrl } from "./hosts";
import { isOwnStoragePath, newStoragePath, validateExternalUrl, validateSaveBody, validateUploadMeta } from "./validate";

test("allowlist admits only listed emails, case-insensitively; empty admits nobody", () => {
  const list = parseAdminEmails(" Owner@Example.com , b@x.io ");
  assert.equal(isAdminEmail("owner@example.com", list), true);
  assert.equal(isAdminEmail("OWNER@EXAMPLE.COM", list), true);
  assert.equal(isAdminEmail("intruder@example.com", list), false);
  assert.equal(isAdminEmail(undefined, list), false);
  assert.equal(isAdminEmail("a@b.c", parseAdminEmails("")), false);
});

test("external URLs: https + approved host only", () => {
  assert.equal(validateExternalUrl("https://upload.wikimedia.org/a.jpg").ok, true);
  assert.equal(validateExternalUrl("https://images.unsplash.com/photo-1").ok, true);
  assert.equal(validateExternalUrl("http://upload.wikimedia.org/a.jpg").ok, false);
  assert.equal(validateExternalUrl("https://evil.example/a.jpg").ok, false);
  assert.equal(validateExternalUrl("https://evil.example/a.jpg", ["evil.example"]).ok, true);
  assert.equal(validateExternalUrl("https://user:pw@upload.wikimedia.org/a.jpg").ok, false);
  assert.equal(validateExternalUrl("https://127.0.0.1/a.jpg", ["127.0.0.1"]).ok, false);
  assert.equal(validateExternalUrl("javascript:alert(1)").ok, false);
  assert.equal(validateExternalUrl("").ok, false);
});

test("upload validation: type and size", () => {
  assert.equal(validateUploadMeta("image/jpeg", 1000).ok, true);
  assert.equal(validateUploadMeta("image/svg+xml", 1000).ok, false);
  assert.equal(validateUploadMeta("image/png", 6 * 1024 * 1024).ok, false);
  assert.equal(validateUploadMeta("image/png", 0).ok, false);
});

test("storage paths stay inside the destination's own folder", () => {
  const p = newStoragePath("el-tunco", "image/webp", 123);
  assert.ok(isOwnStoragePath("el-tunco", p));
  assert.equal(isOwnStoragePath("el-tunco", "other-place/x.jpg"), false);
  assert.equal(isOwnStoragePath("el-tunco", "el-tunco/../x.jpg"), false);
  assert.equal(isOwnStoragePath("el-tunco", "el-tunco/a/b.jpg"), false);
});

test("save body validation", () => {
  const ok = validateSaveBody("el-tunco", { kind: "url", url: "https://upload.wikimedia.org/a.jpg", alt: " Beach ", photographer: "A" });
  assert.ok(ok.ok && ok.value.alt === "Beach");
  assert.equal(validateSaveBody("el-tunco", { kind: "upload", storagePath: "x/y.jpg" }).ok, false);
  assert.equal(validateSaveBody("el-tunco", { kind: "url", url: "https://upload.wikimedia.org/a.jpg", alt: "x".repeat(301) }).ok, false);
  assert.equal(validateSaveBody("el-tunco", null).ok, false);
  assert.equal(validateSaveBody("el-tunco", { kind: "nope" }).ok, false);
});

test("only allowlisted hosts go through next/image", () => {
  assert.equal(isOptimizedImageUrl("https://upload.wikimedia.org/a.jpg"), true);
  assert.equal(isOptimizedImageUrl("https://other.example/a.jpg"), false);
  assert.equal(isOptimizedImageUrl("blob:http://localhost/1"), false);
});
