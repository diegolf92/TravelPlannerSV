// Test support for the planner tests (not a test file itself).

/** In-memory localStorage so the real persisted Zustand store runs under Node. Import first. */
class MemoryStorage {
  private items = new Map<string, string>();
  get length() {
    return this.items.size;
  }
  clear() {
    this.items.clear();
  }
  getItem(key: string) {
    return this.items.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.items.set(key, String(value));
  }
  removeItem(key: string) {
    this.items.delete(key);
  }
  key(index: number) {
    return [...this.items.keys()][index] ?? null;
  }
}

if (typeof globalThis.localStorage === "undefined") {
  Object.defineProperty(globalThis, "localStorage", { value: new MemoryStorage(), configurable: true });
}

/** A planner response as the model would write it, with defaults for omitted parts. */
export function modelOutput(partial: Record<string, unknown>): string {
  return JSON.stringify({
    context: {},
    preferences: { addInterests: [], removeInterests: [], avoid: [], unavoid: [] },
    search: { mode: "keep", interests: [], excludeInterests: [], excludeDestinationIds: [], areas: [] },
    picks: [],
    itinerary: { action: "none", destinationIds: [] },
    reply: "Okay.",
    followUpQuestion: null,
    ...partial,
  });
}

export type RecordedCall = { url: string; headers: Record<string, string>; body: Record<string, unknown> };

/**
 * A fake NVIDIA chat-completions endpoint. Each call returns the next scripted
 * item: a string is used as the model's message content; a number is an HTTP
 * error status; an Error is thrown as a network failure.
 */
export function mockNvidiaApi(script: (string | number | Error)[]) {
  const calls: RecordedCall[] = [];
  const queue = [...script];
  const fetchImpl = async (url: string, init: RequestInit): Promise<Response> => {
    calls.push({
      url,
      headers: Object.fromEntries(new Headers(init.headers).entries()),
      body: JSON.parse(String(init.body)),
    });
    const next = queue.shift();
    if (next === undefined) throw new Error("mockNvidiaApi: no scripted response left");
    if (next instanceof Error) throw next;
    if (typeof next === "number") return new Response(`upstream error ${next}`, { status: next });
    return Response.json({ choices: [{ message: { role: "assistant", content: next } }] });
  };
  return { fetchImpl, calls };
}
