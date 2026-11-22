// Server-side only: calls the NVIDIA API (Nemotron). Imported by the API
// route; never import this from client components — it reads the API key.
import { buildPlannerMessages, type ChatMessage } from "./prompt";
import type { PlannerRequest, PlannerResponse } from "./types";
import { parsePlannerResponse } from "./validate";

export const DEFAULT_NVIDIA_BASE_URL = "https://integrate.api.nvidia.com/v1";
export const DEFAULT_NVIDIA_MODEL = "nvidia/nemotron-3.5-lightning-30b-a3b";

export type PlannerLlmConfig = {
  apiKey: string;
  model: string;
  baseUrl: string;
  /**
   * Sent as `chat_template_kwargs: { enable_thinking }`, the documented
   * thinking switch for Nemotron 3.5 models. false (default) skips the
   * reasoning phase for faster replies; undefined omits the field.
   */
  enableThinking: boolean | undefined;
  timeoutMs: number;
};

function parseThinking(value: string | undefined): boolean | undefined {
  if (value === undefined) return false;
  const normalized = value.trim().toLowerCase();
  if (normalized === "") return undefined;
  return normalized === "true" || normalized === "1" || normalized === "yes";
}

/** Reads configuration from server environment variables; null when no API key is set. */
export function plannerConfigFromEnv(env: Record<string, string | undefined> = process.env): PlannerLlmConfig | null {
  const apiKey = env.NVIDIA_API_KEY?.trim();
  if (!apiKey) return null;
  return {
    apiKey,
    model: env.NVIDIA_MODEL?.trim() || DEFAULT_NVIDIA_MODEL,
    baseUrl: (env.NVIDIA_API_BASE_URL?.trim() || DEFAULT_NVIDIA_BASE_URL).replace(/\/+$/, ""),
    enableThinking: parseThinking(env.NVIDIA_ENABLE_THINKING),
    timeoutMs: Number(env.NVIDIA_TIMEOUT_MS) > 0 ? Number(env.NVIDIA_TIMEOUT_MS) : 30_000,
  };
}

export type PlannerLlmErrorCode = "http" | "timeout" | "network" | "pending" | "invalid_output";

export class PlannerLlmError extends Error {
  readonly code: PlannerLlmErrorCode;

  constructor(code: PlannerLlmErrorCode, message: string) {
    super(message);
    this.name = "PlannerLlmError";
    this.code = code;
  }
}

type FetchLike = (input: string, init: RequestInit) => Promise<Response>;

async function complete(messages: ChatMessage[], config: PlannerLlmConfig, fetchImpl: FetchLike): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.timeoutMs);
  const body: Record<string, unknown> = {
    model: config.model,
    messages,
    temperature: 0.2,
    top_p: 0.9,
    max_tokens: 2048,
    stream: false,
  };
  if (config.enableThinking !== undefined) {
    body.chat_template_kwargs = { enable_thinking: config.enableThinking };
  }

  let response: Response;
  try {
    response = await fetchImpl(`${config.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (error) {
    if (controller.signal.aborted) throw new PlannerLlmError("timeout", `no response within ${config.timeoutMs} ms`);
    throw new PlannerLlmError("network", error instanceof Error ? error.message : "request failed");
  } finally {
    clearTimeout(timer);
  }

  if (response.status === 202) {
    throw new PlannerLlmError("pending", "the API queued the request instead of answering");
  }
  if (!response.ok) {
    const detail = (await response.text().catch(() => "")).slice(0, 200);
    throw new PlannerLlmError("http", `HTTP ${response.status}${detail ? `: ${detail}` : ""}`);
  }

  const payload = (await response.json().catch(() => null)) as {
    choices?: { message?: { content?: unknown } }[];
  } | null;
  const content = payload?.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) {
    throw new PlannerLlmError("invalid_output", "the API returned no message content");
  }
  return content;
}

/**
 * Asks the model to interpret the traveler's message and returns a validated
 * planner response. Retries once with a correction if the output doesn't
 * follow the JSON contract; throws PlannerLlmError if it still doesn't.
 */
export async function requestPlannerResponse(
  request: PlannerRequest,
  config: PlannerLlmConfig,
  fetchImpl: FetchLike = fetch,
): Promise<{ response: PlannerResponse; droppedIds: string[] }> {
  const messages = buildPlannerMessages(request);
  // Places already in this traveler's plan may come from live discovery; let the model refer to them.
  const planIds = [...request.currentSuggestionIds, ...request.approvedIds, ...request.itinerary.map((s) => s.destinationId)];
  let lastError = "";

  for (let attempt = 0; attempt < 2; attempt++) {
    const content = await complete(messages, config, fetchImpl);
    const parsed = parsePlannerResponse(content, planIds);
    if (parsed.ok) return { response: parsed.response, droppedIds: parsed.droppedIds };

    lastError = parsed.error;
    messages.push(
      { role: "assistant", content: content.slice(0, 4000) },
      {
        role: "user",
        content: `That output was rejected (${parsed.error}). Reply again with ONLY the JSON object in the required shape.`,
      },
    );
  }

  throw new PlannerLlmError("invalid_output", lastError);
}
