import {
  PlannerLlmError,
  plannerConfigFromEnv,
  requestPlannerResponse,
} from "@/lib/planner/nemotron";
import { parsePlannerRequest } from "@/lib/planner/request";

/**
 * POST /api/planner — interprets one chat message with the LLM planner.
 *
 * The NVIDIA API key is read here, on the server, and never sent to the
 * browser. Responses:
 *   200 { response, droppedIds }      validated planner decision
 *   400 { error: "bad_request" }       malformed request body
 *   503 { error: "not_configured" }    NVIDIA_API_KEY is not set
 *   502 { error: "upstream_error", code }  the model call failed or returned unusable output
 */
export async function POST(request: Request) {
  const config = plannerConfigFromEnv();
  if (!config) {
    return Response.json({ error: "not_configured" }, { status: 503 });
  }

  let plannerRequest;
  try {
    plannerRequest = parsePlannerRequest(await request.json());
  } catch {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }

  try {
    const { response, droppedIds } = await requestPlannerResponse(plannerRequest, config);
    if (droppedIds.length > 0) {
      console.warn(`[planner] dropped ids not in the catalog: ${droppedIds.join(", ")}`);
    }
    return Response.json({ response, droppedIds });
  } catch (error) {
    const code = error instanceof PlannerLlmError ? error.code : "unknown";
    console.error(`[planner] ${code}: ${error instanceof Error ? error.message : String(error)}`);
    return Response.json({ error: "upstream_error", code }, { status: 502 });
  }
}
