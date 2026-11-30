import { getKey } from "../keyStore";
import { getSettings } from "../settings";
import { mapProviderError } from "../errors";
import { getAvailableSource } from "../context/resolve";
import { ChatError } from "../types";
import { EvaluationRequest, MAX_SOURCE_SUMMARY_CHARS, Quiz, QuizResult, reconcileResult } from "./schema";

const PER_SOURCE_SUMMARY_CHARS = 1800;

/** Short summary of the quiz's sources (library text or the redacted profile). */
export function buildSourceSummary(quiz: Quiz, lookup = getAvailableSource): string | undefined {
  const parts: string[] = [];
  for (const ref of quiz.sources) {
    const src = lookup(ref.id);
    if (!src) continue;
    const text = src.text.length > PER_SOURCE_SUMMARY_CHARS ? `${src.text.slice(0, PER_SOURCE_SUMMARY_CHARS)}…` : src.text;
    parts.push(`## ${src.title}\n${text}`);
  }
  const joined = parts.join("\n\n").slice(0, MAX_SOURCE_SUMMARY_CHARS);
  return joined || undefined;
}

export function buildEvaluationRequest(quiz: Quiz, model?: string, lookup = getAvailableSource): EvaluationRequest {
  return {
    model,
    quiz: {
      title: quiz.title,
      role: quiz.role,
      questions: quiz.questions.map((q) => ({ id: q.id, type: q.type, prompt: q.prompt, options: q.options, rubric: q.rubric })),
    },
    // Ordered { question, answer } pairs.
    answers: quiz.questions.map((q) => ({ questionId: q.id, question: q.prompt, answer: quiz.answers[q.id] ?? "" })),
    sourceSummary: buildSourceSummary(quiz, lookup),
  };
}

export type EvaluateClientResult = { ok: true; result: QuizResult } | { ok: false; error: ChatError };

export async function requestEvaluation(quiz: Quiz, signal?: AbortSignal): Promise<EvaluateClientResult> {
  const settings = getSettings();
  const custom = settings.connection.kind === "custom";
  const key = getKey();
  if (!key) return { ok: false, error: mapProviderError(401, undefined, custom) };

  let res: Response;
  try {
    res = await fetch("/api/quiz/evaluate", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({ ...buildEvaluationRequest(quiz, settings.selectedModel), connection: settings.connection }),
      signal,
    });
  } catch (err) {
    return { ok: false, error: mapProviderError(err, key, custom) };
  }

  let json: any = null;
  try {
    json = await res.json();
  } catch {
    // handled below
  }

  if (!res.ok || !json?.ok) {
    if (json?.kind && json?.message) {
      return { ok: false, error: { kind: json.kind, message: json.message, isKeyError: json.isKeyError } };
    }
    const detail = json?.message || json?.error;
    return { ok: false, error: mapProviderError(detail ? new Error(detail) : res.status, key, custom) };
  }

  // Validate again in the browser before showing any score.
  const result = reconcileResult(json.result, quiz.questions.map((q) => q.id), quiz.answers);
  if (!result) {
    return { ok: false, error: { kind: "general_error", message: "The evaluation did not match the quiz. Retry evaluation." } };
  }
  return { ok: true, result };
}
