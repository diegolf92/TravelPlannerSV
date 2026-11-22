// The NVIDIA (Nemotron) client: request shape, configuration, retries and failures.
import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_NVIDIA_MODEL,
  PlannerLlmError,
  plannerConfigFromEnv,
  requestPlannerResponse,
  type PlannerLlmConfig,
} from "./nemotron.ts";
import { mockNvidiaApi, modelOutput } from "./testing.ts";
import type { PlannerRequest } from "./types.ts";

const config: PlannerLlmConfig = {
  apiKey: "test-key-123",
  model: DEFAULT_NVIDIA_MODEL,
  baseUrl: "https://integrate.api.nvidia.com/v1",
  enableThinking: false,
  timeoutMs: 2000,
};

const request: PlannerRequest = {
  message: "show me lakes",
  history: [
    { role: "user", content: "I'm coming from Toronto for 5 days" },
    { role: "assistant", content: "Great — what kind of places do you enjoy?" },
  ],
  travelerContext: {
    startingLocation: "Toronto",
    durationDays: 5,
    travelersCount: 1,
    interests: ["beaches"],
    avoidInterests: ["museums"],
  },
  activeSearch: null,
  currentSuggestionIds: ["el-tunco"],
  approvedIds: [],
  rejectedIds: [],
  itinerary: [],
};

test("config: requires NVIDIA_API_KEY; model, base URL and thinking are configurable", () => {
  assert.equal(plannerConfigFromEnv({}), null);
  assert.equal(plannerConfigFromEnv({ NVIDIA_API_KEY: "   " }), null);
  const defaults = plannerConfigFromEnv({ NVIDIA_API_KEY: "k" })!;
  assert.equal(defaults.model, "nvidia/nemotron-3.5-lightning-30b-a3b");
  assert.equal(defaults.baseUrl, "https://integrate.api.nvidia.com/v1");
  assert.equal(defaults.enableThinking, false);
  const custom = plannerConfigFromEnv({
    NVIDIA_API_KEY: "k",
    NVIDIA_MODEL: "nvidia/nemotron-3-ultra-550b-a55b",
    NVIDIA_API_BASE_URL: "http://localhost:9000/v1/",
    NVIDIA_ENABLE_THINKING: "true",
  })!;
  assert.equal(custom.model, "nvidia/nemotron-3-ultra-550b-a55b");
  assert.equal(custom.baseUrl, "http://localhost:9000/v1");
  assert.equal(custom.enableThinking, true);
  assert.equal(plannerConfigFromEnv({ NVIDIA_API_KEY: "k", NVIDIA_ENABLE_THINKING: "" })!.enableThinking, undefined);
});

test("thinking switch: sent as chat_template_kwargs, omitted when unset; no reasoning_effort", async () => {
  for (const [enableThinking, expected] of [
    [false, { enable_thinking: false }],
    [true, { enable_thinking: true }],
    [undefined, undefined],
  ] as const) {
    const api = mockNvidiaApi([modelOutput({})]);
    await requestPlannerResponse(request, { ...config, enableThinking }, api.fetchImpl);
    assert.deepEqual(api.calls[0].body.chat_template_kwargs, expected);
    assert.ok(!("reasoning_effort" in api.calls[0].body));
  }
});

test("conversation turns strictly alternate and end with the traveler, as the model requires", async () => {
  const messy: PlannerRequest = {
    ...request,
    history: [
      { role: "assistant", content: "Welcome back!" },
      { role: "user", content: "hi" },
      { role: "user", content: "show me beaches" },
      { role: "assistant", content: "Here are beaches." },
      { role: "assistant", content: "Anything else?" },
      { role: "user", content: "unanswered" },
    ],
  };
  const api = mockNvidiaApi([modelOutput({})]);
  await requestPlannerResponse(messy, config, api.fetchImpl);
  const roles = (api.calls[0].body.messages as { role: string }[]).map((m) => m.role);
  assert.equal(roles[0], "system");
  const turns = roles.slice(1);
  assert.equal(turns[0], "user");
  assert.equal(turns[turns.length - 1], "user");
  for (let i = 1; i < turns.length; i++) assert.notEqual(turns[i], turns[i - 1], `turns ${i - 1} and ${i} repeat a role`);
  const contents = (api.calls[0].body.messages as { content: string }[]).map((m) => m.content).join("\n");
  for (const text of ["Welcome back!", "show me beaches", "Anything else?", "unanswered"]) {
    assert.ok(contents.includes(text), `"${text}" is kept`);
  }
});

test("sends an OpenAI-compatible request with the catalog, history and current plan", async () => {
  const api = mockNvidiaApi([modelOutput({ reply: "Here are the lakes." })]);
  const { response } = await requestPlannerResponse(request, config, api.fetchImpl);
  assert.equal(response.reply, "Here are the lakes.");

  const [call] = api.calls;
  assert.equal(call.url, "https://integrate.api.nvidia.com/v1/chat/completions");
  assert.equal(call.headers.authorization, "Bearer test-key-123");
  assert.equal(call.body.model, DEFAULT_NVIDIA_MODEL);
  assert.equal(call.body.stream, false);
  assert.deepEqual(call.body.chat_template_kwargs, { enable_thinking: false });

  const messages = call.body.messages as { role: string; content: string }[];
  assert.equal(messages[0].role, "system");
  assert.match(messages[0].content, /lake-coatepeque \| Lake Coatepeque/, "catalog is in the prompt");
  assert.match(messages[0].content, /Respond with ONLY one JSON object/);
  assert.deepEqual(
    messages.slice(1, 3).map((m) => m.role),
    ["user", "assistant"],
    "earlier conversation is passed as chat turns",
  );
  const last = messages[messages.length - 1].content;
  assert.match(last, /Traveler's new message: show me lakes/);
  assert.match(last, /"startingLocation":"Toronto"/);
  assert.match(last, /"avoid":\["museums"\]/);
  assert.match(last, /"currentSuggestions":\[\{"id":"el-tunco","name":"El Tunco Beach"\}\]/);
});

test("retries once with a correction when the output breaks the contract", async () => {
  const api = mockNvidiaApi(["I think you'd love the lakes!", modelOutput({ reply: "Lakes it is." })]);
  const { response } = await requestPlannerResponse(request, config, api.fetchImpl);
  assert.equal(response.reply, "Lakes it is.");
  assert.equal(api.calls.length, 2);
  const retryMessages = api.calls[1].body.messages as { role: string; content: string }[];
  assert.match(retryMessages[retryMessages.length - 1].content, /output was rejected/);
});

test("failures raise typed errors that never contain the API key", async () => {
  const cases: [(string | number | Error)[], string][] = [
    [[401], "http"],
    [[500], "http"],
    [[new Error("ECONNRESET")], "network"],
    [["not json", "still not json"], "invalid_output"],
  ];
  for (const [script, code] of cases) {
    const api = mockNvidiaApi(script);
    await assert.rejects(
      requestPlannerResponse(request, config, api.fetchImpl),
      (error: unknown) =>
        error instanceof PlannerLlmError && error.code === code && !error.message.includes(config.apiKey),
      `expected ${code}`,
    );
  }
});

test("times out instead of hanging", async () => {
  const neverAnswers = (_url: string, init: RequestInit) =>
    new Promise<Response>((_resolve, reject) => {
      init.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")));
    });
  await assert.rejects(
    requestPlannerResponse(request, { ...config, timeoutMs: 50 }, neverAnswers),
    (error: unknown) => error instanceof PlannerLlmError && error.code === "timeout",
  );
});
