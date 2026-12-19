import assert from "node:assert/strict";
import { test } from "node:test";
import { buildAdminEnvReport } from "./diagnostics";

const all = {
  NEXT_PUBLIC_SUPABASE_URL: "https://secret-project.supabase.co",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-secret",
  SUPABASE_SERVICE_ROLE_KEY: "service-secret",
  ADMIN_EMAILS: "owner@example.com",
};

test("everything set: nothing missing", () => {
  const r = buildAdminEnvReport(all, all);
  assert.deepEqual(r.missingAtRuntime, []);
  assert.deepEqual(r.needsRedeploy, []);
});

test("missing and blank variables are reported by name", () => {
  const r = buildAdminEnvReport({ ...all, ADMIN_EMAILS: "   ", SUPABASE_SERVICE_ROLE_KEY: undefined }, all);
  assert.deepEqual(r.missingAtRuntime, ["SUPABASE_SERVICE_ROLE_KEY", "ADMIN_EMAILS"]);
});

test("NEXT_PUBLIC var present now but absent at build -> needs redeploy", () => {
  const r = buildAdminEnvReport(all, { NEXT_PUBLIC_SUPABASE_URL: "" });
  assert.deepEqual(r.needsRedeploy, ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"]);
});

test("the report never contains any value", () => {
  const text = JSON.stringify(buildAdminEnvReport(all, all));
  for (const v of Object.values(all)) assert.ok(!text.includes(v));
  assert.ok(!/\d/.test(text), "no lengths or counts");
});
