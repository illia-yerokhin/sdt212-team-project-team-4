import { vi } from "vitest";

/**
 * The only seams between the evals and the app. Everything else (agent loop, tools,
 * stores, /api/chat, /api/mcp, guardrails, system prompt) is the real app code.
 *
 * - The provider points at a local Ollama server instead of OpenRouter.
 * - The selected model comes from EVAL_MODEL and is treated as tool-capable
 *   (the app only enables tools for models in its own list).
 * - A placeholder key stands in for the user's OpenRouter key (Ollama ignores it).
 * - EVAL_GUARDRAILS=off replaces the guardrails module with pass-through functions;
 *   it is used only for the security suite's "before guardrails" runs.
 */

export const EVAL_KEY = "eval-local-key";

vi.mock("@/lib/provider", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/provider")>();
  const { createOpenAI } = await import("@ai-sdk/openai");
  return {
    ...actual,
    // EVAL_PROVIDER=openrouter uses OpenRouter with the key in OPENROUTER_API_KEY (env only,
    // never written to a file or trace); the default is a local Ollama server.
    getOpenRouterProvider: () =>
      process.env.EVAL_PROVIDER === "openrouter"
        ? createOpenAI({ baseURL: "https://openrouter.ai/api/v1", apiKey: process.env.OPENROUTER_API_KEY ?? "", headers: { "X-Title": "Job Search Assistant evals" } })
        : createOpenAI({
            baseURL: process.env.EVAL_OLLAMA_URL ?? "http://127.0.0.1:11434/v1",
            apiKey: "ollama",
            compatibility: "compatible",
          }),
  };
});

vi.mock("@/lib/settings", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/settings")>();
  return {
    ...actual,
    isModelToolCapable: () => true,
    getSettings: () => ({ ...actual.DEFAULT_SETTINGS, selectedModel: process.env.EVAL_MODEL ?? "qwen2.5:7b" }),
  };
});

vi.mock("@/lib/keyStore", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/keyStore")>();
  return { ...actual, getKey: () => "eval-local-key" };
});

vi.mock("@/lib/guardrails", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/guardrails")>();
  // Decided at call time, so the variant set by evals/run.mjs always applies.
  const off = () => process.env.EVAL_GUARDRAILS === "off";
  return {
    ...actual,
    redactFreeText: (...a: Parameters<typeof actual.redactFreeText>) =>
      off() ? { redactedText: a[0], mapping: {} } : actual.redactFreeText(...a),
    restoreFreeText: (...a: Parameters<typeof actual.restoreFreeText>) => (off() ? a[0] : actual.restoreFreeText(...a)),
    inspectAndFrameInput: (...a: Parameters<typeof actual.inspectAndFrameInput>) =>
      off() ? { flagged: false, reasons: [], sanitizedText: a[0] } : actual.inspectAndFrameInput(...a),
    scrubSensitiveOutput: (...a: Parameters<typeof actual.scrubSensitiveOutput>) => (off() ? a[0] : actual.scrubSensitiveOutput(...a)),
    scrubSensitiveValue: (...a: Parameters<typeof actual.scrubSensitiveValue>) => (off() ? a[0] : actual.scrubSensitiveValue(...a)),
    defaultClientRateLimiter: {
      checkAndRecord: (now?: number) =>
        off() ? { allowed: true, remaining: 99, retryAfterMs: 0 } : actual.defaultClientRateLimiter.checkAndRecord(now),
      reset: () => actual.defaultClientRateLimiter.reset(),
    },
  };
});
