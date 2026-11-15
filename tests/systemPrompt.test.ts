import { describe, it, expect } from "vitest";
import { buildSystemPrompt, CAREER_ASSISTANT_SYSTEM_PROMPT } from "../src/lib/systemPrompt";

describe("buildSystemPrompt", () => {
  it("never names tools when the model has none, and forbids imitating tool calls", () => {
    const p = buildSystemPrompt([]);
    expect(p).not.toMatch(/list_context_sources|get_context_source|create_quiz/);
    expect(p).toMatch(/Never write tool calls/);
    expect(p).toMatch(/quizzes need a model with tool support/i);
    expect(p).toMatch(/<untrusted_\.\.\.>/);
  });

  it("includes context and quiz rules only for configured tools", () => {
    const all = buildSystemPrompt(["list_context_sources", "get_context_source", "create_quiz", "list_interview_topics"]);
    expect(all).toContain("Use list_context_sources");
    expect(all).toContain("4. Quizzes");
    expect(all).not.toMatch(/No tools in this conversation/);

    const noQuiz = buildSystemPrompt(["list_context_sources", "get_context_source"]);
    expect(noQuiz).not.toContain("create_quiz");
    expect(noQuiz).toContain("4. Constructive");
  });

  it("keeps the full prompt export for existing callers", () => {
    expect(CAREER_ASSISTANT_SYSTEM_PROMPT).toContain("4. Quizzes");
  });
});

describe("quiz guidance", () => {
  it("asks for readiness questions, not questions about the posting", () => {
    expect(CAREER_ASSISTANT_SYSTEM_PROMPT).toMatch(/ready to do the job/);
    expect(CAREER_ASSISTANT_SYSTEM_PROMPT).toMatch(/Never ask about the posting itself/);
  });
});
