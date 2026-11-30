import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("../src/lib/provider", () => ({
  getOpenRouterProvider: vi.fn(() => vi.fn(() => ({ provider: "openrouter" }))),
  getCustomProvider: vi.fn(() => ({ chat: vi.fn((model) => ({ provider: "custom", model })) })),
}));
vi.mock("../src/lib/quiz/evaluate", () => ({ evaluateQuiz: vi.fn(async () => ({ ok: true, mode: "json-text", result: { summary: "Fixture" } })) }));
import { POST } from "../app/api/quiz/evaluate/route";
import { evaluateQuiz } from "../src/lib/quiz/evaluate";
import { getOpenRouterProvider, getCustomProvider } from "../src/lib/provider";
const connection = { kind: "custom", baseUrl: "https://api.provider.com/v1", supportsTools: false };
function request(extra: Record<string, unknown> = {}) {
  return new NextRequest("http://localhost/api/quiz/evaluate", { method: "POST", headers: { Authorization: "Bearer fake-key" }, body: JSON.stringify({
    quiz: { title: "Quiz", role: "Developer", questions: [{ id: "q1", type: "open", prompt: "Explain indexes", rubric: "B-tree" }] },
    answers: [{ questionId: "q1", question: "Explain indexes", answer: "B-tree" }], ...extra,
  }) });
}
describe("quiz provider selection", () => {
  beforeEach(() => vi.clearAllMocks());
  it("keeps legacy grading on OpenRouter", async () => {
    expect((await POST(request())).status).toBe(200);
    expect(getOpenRouterProvider).toHaveBeenCalledWith("fake-key");
    expect(getCustomProvider).not.toHaveBeenCalled();
  });
  it("grades with the manually selected provider and exact model", async () => {
    expect((await POST(request({ connection, model: "custom-model" }))).status).toBe(200);
    expect(getCustomProvider).toHaveBeenCalledWith("fake-key", connection);
    expect(evaluateQuiz).toHaveBeenCalledWith({ provider: "custom", model: "custom-model" }, expect.objectContaining({ connection }));
    expect(getOpenRouterProvider).not.toHaveBeenCalled();
  });
  it("does not fall back to OpenRouter for incomplete or unsafe custom settings", async () => {
    expect((await POST(request({ connection }))).status).toBe(400);
    expect((await POST(request({ connection: { ...connection, baseUrl: "https://127.0.0.1/v1" }, model: "x" }))).status).toBe(400);
    expect(evaluateQuiz).not.toHaveBeenCalled();
    expect(getOpenRouterProvider).not.toHaveBeenCalled();
  });
});
