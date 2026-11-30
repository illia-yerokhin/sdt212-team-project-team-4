import { z } from "zod";
import { ProviderConnectionSchema } from "../providerConfig";

export const MIN_QUIZ_QUESTIONS = 3;
export const MAX_QUIZ_QUESTIONS = 10;
export const MAX_ANSWER_CHARS = 2000;
export const MAX_CHOICE_RATIO = 0.3;
export const MAX_SOURCE_SUMMARY_CHARS = 4000;

export const QuestionTypeSchema = z.enum(["open", "single_choice"]);
export type QuestionType = z.infer<typeof QuestionTypeSchema>;

/** A question as the model proposes it in create_quiz. */
export const QuestionInputSchema = z.object({
  prompt: z.string().trim().min(5, "A question prompt is too short.").max(500, "A question prompt is at most 500 characters."),
  type: QuestionTypeSchema,
  options: z.array(z.string().trim().min(1).max(200)).optional(),
  rubric: z
    .string()
    .trim()
    .min(5, "Each question needs grading notes (rubric): the key points a good answer covers.")
    .max(1000),
  topic: z.string().trim().max(80).optional(),
});
export type QuestionInput = z.infer<typeof QuestionInputSchema>;

/**
 * Questions about the posting itself ("What education does this position require?")
 * test reading, not readiness. Narrow patterns (EN/UK/RU) so real questions pass.
 */
const ABOUT_POSTING_PATTERNS: RegExp[] = [
  /\b(the|this|that)\s+(job\s+)?(posting|vacancy|job\s+ad|advert(isement)?|job\s+description|listing)\b/i,
  /\b(what|which)\b[^?]{0,60}\b(is|are)\s+(required|needed|expected)\s+(for|in|by)\s+(this|the)\s+(role|position|job)\b/i,
  /\b(what|which)\b[^?]{0,60}\b(do\s+you|does\s+one|would\s+you)\s+need\s+(to\s+have\s+)?(for|to\s+get)\s+(this|the)\s+(role|position|job)\b/i,
  /\b(what|which)\s+(education|degree|diploma|qualification|certificat\w*|years?\s+of\s+experience)\b[^?]{0,60}\b(role|position|job)\b/i,
  /(ваканс|оголошенн)/i,
  /(яка|яку|які|який|скільки)[^?]{0,60}(потрібн|необхідн|вимага|має\s+бути)[^?]{0,40}(посад|позиці|роботи|ролі)/i,
  /(какое|какая|какие|сколько)[^?]{0,60}(нужн|необходим|требу|должн)[^?]{0,40}(должност|позици|работ|роли)/i,
];

export function asksAboutPosting(prompt: string): boolean {
  return ABOUT_POSTING_PATTERNS.some((re) => re.test(prompt));
}

export function maxChoiceQuestions(total: number): number {
  return Math.floor(total * MAX_CHOICE_RATIO);
}

export const CreateQuizArgsSchema = z
  .object({
    title: z.string().trim().min(3).max(120),
    role: z.string().trim().min(2).max(120),
    questions: z
      .array(QuestionInputSchema)
      .min(MIN_QUIZ_QUESTIONS, `A quiz needs at least ${MIN_QUIZ_QUESTIONS} questions.`)
      .max(MAX_QUIZ_QUESTIONS, `A quiz has at most ${MAX_QUIZ_QUESTIONS} questions.`),
    sourceIds: z.array(z.string().max(64)).max(10).optional(),
  })
  .superRefine((quiz, ctx) => {
    quiz.questions.forEach((q, i) => {
      if (asksAboutPosting(q.prompt)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["questions", i, "prompt"],
          message: `Question ${i + 1} asks about the posting itself. Rewrite it to check whether the candidate can do the job (knowledge, a practical task or a work scenario); it must make sense to someone who never saw the posting.`,
        });
      }
      if (q.type === "single_choice") {
        const n = q.options?.length ?? 0;
        if (n < 2 || n > 5) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["questions", i, "options"], message: `Question ${i + 1}: single_choice needs 2 to 5 options.` });
        } else if (new Set(q.options!.map((o) => o.toLowerCase())).size !== n) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["questions", i, "options"], message: `Question ${i + 1}: options must be different.` });
        }
      } else if (q.options && q.options.length > 0) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["questions", i, "options"], message: `Question ${i + 1}: open questions have no options.` });
      }
    });
    const choices = quiz.questions.filter((q) => q.type === "single_choice").length;
    const allowed = maxChoiceQuestions(quiz.questions.length);
    if (choices > allowed) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["questions"],
        message: `Too many single_choice questions (${choices}); at most ${allowed} of ${quiz.questions.length}. Prefer open-ended questions.`,
      });
    }
  });
export type CreateQuizArgs = z.infer<typeof CreateQuizArgsSchema>;

export interface QuizQuestion extends QuestionInput {
  id: string;
}

export type QuizStatus = "offered" | "open" | "submitted" | "evaluated" | "failed" | "dismissed";

export interface QuizSourceRef {
  id: string;
  title: string;
}

export interface Quiz {
  id: string;
  conversationId: string;
  title: string;
  role: string;
  sources: QuizSourceRef[];
  questions: QuizQuestion[];
  status: QuizStatus;
  answers: Record<string, string>;
  result?: QuizResult;
  error?: string;
  createdAt: number;
  submittedAt?: number;
}

/** What the browser sends to /api/quiz/evaluate. */
export const AnswerPairSchema = z.object({
  questionId: z.string().min(1).max(16),
  question: z.string().min(1).max(500),
  answer: z.string().max(MAX_ANSWER_CHARS),
});
export type AnswerPair = z.infer<typeof AnswerPairSchema>;

export const EvaluationRequestSchema = z.object({
  connection: ProviderConnectionSchema.optional(),
  model: z.string().min(1).max(200).optional(),
  quiz: z.object({
    title: z.string().min(1).max(120),
    role: z.string().min(1).max(120),
    questions: z
      .array(
        z.object({
          id: z.string().min(1).max(16),
          type: QuestionTypeSchema,
          prompt: z.string().min(1).max(500),
          options: z.array(z.string().max(200)).max(5).optional(),
          rubric: z.string().max(1000),
        })
      )
      .min(1)
      .max(MAX_QUIZ_QUESTIONS),
  }),
  /** Ordered list of { question, answer } pairs (with ids). */
  answers: z.array(AnswerPairSchema).min(1).max(MAX_QUIZ_QUESTIONS),
  sourceSummary: z.string().max(MAX_SOURCE_SUMMARY_CHARS).optional(),
});
export type EvaluationRequest = z.infer<typeof EvaluationRequestSchema>;

export const VerdictSchema = z.enum(["good", "partial", "missing", "skipped"]);
export type Verdict = z.infer<typeof VerdictSchema>;

export const QuizResultItemSchema = z.object({
  questionId: z.string().min(1).max(16),
  verdict: VerdictSchema,
  score: z.number().int().min(0).max(10),
  feedback: z.string().max(1500),
  modelAnswer: z.string().max(2000),
});

export const QuizResultSchema = z.object({
  overallScore: z.number().int().min(0).max(100),
  summary: z.string().min(1).max(1500),
  items: z.array(QuizResultItemSchema).min(1).max(MAX_QUIZ_QUESTIONS),
  weakTopics: z.array(z.string().min(1).max(80)).max(8),
});
export type QuizResult = z.infer<typeof QuizResultSchema>;
export type QuizResultItem = z.infer<typeof QuizResultItemSchema>;

/**
 * Checks a model result against the quiz: exactly one item per question, in the
 * quiz order, and empty answers forced to "skipped" with score 0. Returns null
 * when the result does not fit the quiz.
 */
export function reconcileResult(
  raw: unknown,
  questionIds: string[],
  answers: Record<string, string>
): QuizResult | null {
  const parsed = QuizResultSchema.safeParse(raw);
  if (!parsed.success) return null;
  const byId = new Map(parsed.data.items.map((i) => [i.questionId, i]));
  if (byId.size !== parsed.data.items.length) return null;
  const items: QuizResultItem[] = [];
  for (const id of questionIds) {
    const item = byId.get(id);
    if (!item) return null;
    const empty = !(answers[id] ?? "").trim();
    items.push(empty ? { ...item, verdict: "skipped", score: 0 } : item.verdict === "skipped" ? { ...item, verdict: "missing" } : item);
  }
  if (items.length !== byId.size) return null;
  // Overall score is recomputed from the items so the summary cannot inflate it.
  const overallScore = Math.round((items.reduce((n, i) => n + i.score, 0) / (items.length * 10)) * 100);
  return { ...parsed.data, items, overallScore };
}
