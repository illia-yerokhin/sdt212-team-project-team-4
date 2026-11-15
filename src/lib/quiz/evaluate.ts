import { generateObject, generateText, type LanguageModel } from "ai";
import { buildGraderPrompt, extractJsonObject, GRADER_SYSTEM_PROMPT } from "./evaluatePrompt";
import { EvaluationRequest, QuizResult, QuizResultSchema, reconcileResult } from "./schema";

export type EvaluateOutcome =
  | { ok: true; result: QuizResult; mode: "structured" | "json-text" }
  | { ok: false; reason: "invalid_output" };

/** Errors that a retry in another mode cannot fix (key, credit, rate limit, provider down). */
export function isProviderError(err: unknown): boolean {
  const e = err as any;
  const status = e?.statusCode ?? e?.status;
  if (typeof status === "number" && (status === 401 || status === 402 || status === 403 || status === 429 || status >= 500)) return true;
  const msg = String(e?.message ?? "").toLowerCase();
  return /unauthorized|invalid api key|credit|rate limit|too many requests|network|fetch failed/.test(msg);
}

/**
 * Grades a quiz: structured output first, then one JSON-in-text attempt.
 * Provider errors are rethrown so the route maps them to error kinds.
 */
export async function evaluateQuiz(model: LanguageModel, req: EvaluationRequest): Promise<EvaluateOutcome> {
  const questionIds = req.quiz.questions.map((q) => q.id);
  const answers = Object.fromEntries(req.answers.map((a) => [a.questionId, a.answer]));

  try {
    const { object } = await generateObject({
      model,
      schema: QuizResultSchema,
      system: GRADER_SYSTEM_PROMPT,
      prompt: buildGraderPrompt(req),
      temperature: 0,
    });
    const result = reconcileResult(object, questionIds, answers);
    if (result) return { ok: true, result, mode: "structured" };
  } catch (err) {
    if (isProviderError(err)) throw err;
    // Model or provider without structured output: fall through to the text attempt.
  }

  const { text } = await generateText({
    model,
    system: GRADER_SYSTEM_PROMPT,
    prompt: buildGraderPrompt(req, undefined, true),
    temperature: 0,
  });
  const result = reconcileResult(extractJsonObject(text), questionIds, answers);
  return result ? { ok: true, result, mode: "json-text" } : { ok: false, reason: "invalid_output" };
}
