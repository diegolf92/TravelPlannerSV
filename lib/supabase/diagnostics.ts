// TEMPORARY: explains why adminConfigured() is false. Reports only variable NAMES and
// true/false — never values, fragments or lengths. Remove once Developer Mode works.

export const ADMIN_ENV_NAMES = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "ADMIN_EMAILS",
] as const;

type Name = (typeof ADMIN_ENV_NAMES)[number];
type Source = Partial<Record<Name, string | undefined>>;

const isSet = (v: string | undefined) => typeof v === "string" && v.trim() !== "";

export type AdminEnvReport = {
  /** Name -> is it set (non-empty) in the running function. */
  runtime: Record<Name, boolean>;
  /** Name -> was it set when the app was BUILT (NEXT_PUBLIC_* are frozen into the bundle at build). Server-only vars have no build value. */
  build: Partial<Record<Name, boolean>>;
  missingAtRuntime: Name[];
  /** NEXT_PUBLIC_* missing in the build snapshot although present now: the deployment predates the variable -> redeploy. */
  needsRedeploy: Name[];
};

export function buildAdminEnvReport(runtimeEnv: Source, buildEnv: Source): AdminEnvReport {
  const runtime = {} as Record<Name, boolean>;
  const build: Partial<Record<Name, boolean>> = {};
  for (const name of ADMIN_ENV_NAMES) {
    runtime[name] = isSet(runtimeEnv[name]);
    if (name.startsWith("NEXT_PUBLIC_")) build[name] = isSet(buildEnv[name]);
  }
  return {
    runtime,
    build,
    missingAtRuntime: ADMIN_ENV_NAMES.filter((n) => !runtime[n]),
    needsRedeploy: ADMIN_ENV_NAMES.filter((n) => n.startsWith("NEXT_PUBLIC_") && runtime[n] && !build[n]),
  };
}

/** Reads this function's environment. The literal accesses below are inlined by Next at build time (build snapshot); the bracket accesses are read live (runtime). */
export function currentAdminEnvReport(): AdminEnvReport {
  const live = process.env as Record<string, string | undefined>;
  const runtimeEnv: Source = {};
  for (const name of ADMIN_ENV_NAMES) runtimeEnv[name] = live[name];
  const buildEnv: Source = {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  };
  return buildAdminEnvReport(runtimeEnv, buildEnv);
}

export function logAdminEnvDiagnostic(): void {
  const r = currentAdminEnvReport();
  console.error(
    "[kai-admin-diagnostic] Developer Mode not configured.",
    JSON.stringify({
      vercelEnv: process.env.VERCEL_ENV ?? "unknown",
      missingAtRuntime: r.missingAtRuntime,
      needsRedeploy: r.needsRedeploy,
      runtime: r.runtime,
      build: r.build,
    }),
  );
}
