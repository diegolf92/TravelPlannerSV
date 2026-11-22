// Run with: node --test lib/*.test.ts (or `npm test`)

import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import test from "node:test";
import { createId } from "./create-id.ts";

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

test("uses crypto.randomUUID when it's available", () => {
  const id = createId({ randomUUID: () => "11111111-1111-4111-8111-111111111111" });
  assert.equal(id, "11111111-1111-4111-8111-111111111111");
});

test("falls back to getRandomValues when randomUUID is missing (insecure context)", () => {
  const insecureCrypto = { getRandomValues: (a: Uint8Array) => webcrypto.getRandomValues(a) };
  const ids = Array.from({ length: 1000 }, () => createId(insecureCrypto));
  ids.forEach((id) => assert.match(id, UUID_V4));
  assert.equal(new Set(ids).size, ids.length);
});

test("still produces unique UUID-shaped ids with no Web Crypto at all", () => {
  const ids = Array.from({ length: 1000 }, () => createId(undefined));
  ids.forEach((id) => assert.match(id, UUID_V4));
  assert.equal(new Set(ids).size, ids.length);
});
