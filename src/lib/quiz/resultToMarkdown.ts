import type { Quiz, QuizResult, Verdict } from "./schema";

const VERDICT_LABEL: Record<Verdict, string> = {
  good: "Good",
  partial: "Partial",
  missing: "Missing",
  skipped: "Skipped",
};

const MAX_ANSWER_IN_SUMMARY = 600;

function clip(text: string, max: number): string {
  const t = text.trim();
  return t.length > max ? `${t.slice(0, max)}…` : t;
}

/** Compact user message recording what was submitted (goes into the chat history). */
export function answersToUserMessage(quiz: Quiz): string {
  const lines = [`Quiz answers submitted: ${quiz.title}`];
  quiz.questions.forEach((q, i) => {
    const a = (quiz.answers[q.id] ?? "").trim();
    lines.push(`${i + 1}. ${clip(q.prompt, 200)}\n   Answer: ${a ? clip(a, MAX_ANSWER_IN_SUMMARY) : "(skipped)"}`);
  });
  return lines.join("\n");
}

/** Assistant message with the evaluation, so follow-up questions can use it. */
export function resultToMarkdown(quiz: Quiz, result: QuizResult): string {
  const lines = [`**Quiz results: ${quiz.title}** — ${result.overallScore}/100`, "", result.summary, ""];
  result.items.forEach((item, i) => {
    const q = quiz.questions.find((x) => x.id === item.questionId);
    lines.push(`**${i + 1}. ${q ? clip(q.prompt, 200) : item.questionId}** — ${VERDICT_LABEL[item.verdict]}, ${item.score}/10`);
    if (item.feedback) lines.push(`- Feedback: ${item.feedback}`);
    if (item.modelAnswer) lines.push(`- Model answer: ${item.modelAnswer}`);
    lines.push("");
  });
  if (result.weakTopics.length) lines.push(`**Topics to work on:** ${result.weakTopics.join(", ")}`);
  return lines.join("\n").trim();
}
