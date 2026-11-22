import type { PlannerRequest, PlannerResponse } from "./types";

export type PlannerCallResult =
  | { ok: true; response: PlannerResponse; droppedIds: string[] }
  | { ok: false; reason: "not_configured" | "unavailable" };

const CLIENT_TIMEOUT_MS = 45_000;

/** Calls the server-side planner route. Never throws; failures come back as a reason. */
export async function callPlanner(
  request: PlannerRequest,
  fetchImpl: typeof fetch = fetch,
): Promise<PlannerCallResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);
  try {
    const res = await fetchImpl("/api/planner", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
      signal: controller.signal,
    });
    const body = (await res.json().catch(() => null)) as
      | { response?: PlannerResponse; droppedIds?: unknown; error?: string }
      | null;
    if (res.ok && body?.response && typeof body.response.reply === "string") {
      const droppedIds = Array.isArray(body.droppedIds)
        ? body.droppedIds.filter((id): id is string => typeof id === "string")
        : [];
      return { ok: true, response: body.response, droppedIds };
    }
    return { ok: false, reason: body?.error === "not_configured" ? "not_configured" : "unavailable" };
  } catch {
    return { ok: false, reason: "unavailable" };
  } finally {
    clearTimeout(timer);
  }
}
