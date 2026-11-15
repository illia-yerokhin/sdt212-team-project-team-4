import { describe, it, expect, beforeEach } from "vitest";
import { installWindowStorage, MemoryStorage } from "./helpers/memoryStorage";
import { CreateQuizArgsSchema, reconcileResult, Quiz, MAX_ANSWER_CHARS } from "../src/lib/quiz/schema";
import { QuizStore, QUIZ_STORAGE_KEY, quizStore } from "../src/lib/quiz/quizStore";
import { defaultToolRegistry } from "../src/lib/tools";
import { userAskedForQuiz } from "../src/lib/tools/createQuiz";
import { sourceStore } from "../src/lib/context/sourceStore";
import { buildEvaluationRequest } from "../src/lib/quiz/evaluateClient";
import { answersToUserMessage, resultToMarkdown } from "../src/lib/quiz/resultToMarkdown";

const open = (n: number) => ({ prompt: `Open question number ${n}?`, type: "open" as const, rubric: "Key points here" });
const choice = { prompt: "Pick the right one?", type: "single_choice" as const, options: ["A", "B", "C"], rubric: "B is right" };

describe("CreateQuizArgsSchema", () => {
  const base = { title: "Backend quiz", role: "Backend developer" };

  it("accepts a valid mostly-open quiz", () => {
    expect(CreateQuizArgsSchema.safeParse({ ...base, questions: [open(1), open(2), open(3), choice] }).success).toBe(true);
  });

  it.each([
    ["too few questions", [open(1), open(2)], /at least 3/],
    ["too many questions", Array.from({ length: 11 }, (_, i) => open(i)), /at most 10/],
    ["too many choice questions", [open(1), open(2), choice, { ...choice, prompt: "Another pick?" }], /Too many single_choice/],
    ["choice without options", [open(1), open(2), open(3), { ...choice, options: undefined }], /2 to 5 options/],
    ["options on an open question", [open(1), open(2), { ...open(3), options: ["x", "y"] }], /no options/],
    ["missing rubric", [open(1), open(2), { prompt: "Question three?", type: "open" }], /Required|rubric/],
    ["duplicate options", [open(1), open(2), open(3), { ...choice, options: ["A", "a"] }], /different/],
  ])("rejects %s with a named reason", (_label, questions, reason) => {
    const res = CreateQuizArgsSchema.safeParse({ ...base, questions });
    expect(res.success).toBe(false);
    if (!res.success) expect(res.error.issues.map((i) => i.message).join(" ")).toMatch(reason as RegExp);
  });
});

describe("reconcileResult", () => {
  const ids = ["q1", "q2"];
  const item = (questionId: string, verdict: string, score: number) => ({ questionId, verdict, score, feedback: "f", modelAnswer: "m" });

  it("forces empty answers to skipped/0 and recomputes the overall score", () => {
    const res = reconcileResult(
      { overallScore: 100, summary: "s", items: [item("q2", "good", 10), item("q1", "good", 8)], weakTopics: [] },
      ids,
      { q1: "answer", q2: "" }
    );
    expect(res?.items.map((i) => i.questionId)).toEqual(["q1", "q2"]);
    expect(res?.items[1]).toMatchObject({ verdict: "skipped", score: 0 });
    expect(res?.overallScore).toBe(40);
  });

  it("rejects missing, duplicate or out-of-range items", () => {
    expect(reconcileResult({ overallScore: 1, summary: "s", items: [item("q1", "good", 5)], weakTopics: [] }, ids, {})).toBeNull();
    expect(reconcileResult({ overallScore: 1, summary: "s", items: [item("q1", "good", 5), item("q1", "good", 5)], weakTopics: [] }, ids, {})).toBeNull();
    expect(reconcileResult({ overallScore: 1, summary: "s", items: [item("q1", "good", 11), item("q2", "good", 5)], weakTopics: [] }, ids, {})).toBeNull();
    expect(reconcileResult("not json", ids, {})).toBeNull();
  });
});

function makeQuiz(over: Partial<Quiz> = {}): Quiz {
  return {
    id: "call_1",
    conversationId: "c1",
    title: "T",
    role: "R",
    sources: [],
    questions: [{ id: "q1", type: "open", prompt: "Explain X?", rubric: "r" }, { id: "q2", type: "open", prompt: "Explain Y?", rubric: "r" }],
    status: "open",
    answers: {},
    createdAt: Date.now(),
    ...over,
  };
}

describe("QuizStore", () => {
  let storage: MemoryStorage;
  let store: QuizStore;
  beforeEach(() => {
    storage = new MemoryStorage();
    store = new QuizStore(() => storage);
  });

  it("keeps drafts across re-initialization and caps answer length", () => {
    store.save(makeQuiz());
    store.setAnswer("call_1", "q1", "x".repeat(MAX_ANSWER_CHARS + 50));
    const again = new QuizStore(() => storage);
    expect(again.get("call_1")?.answers.q1.length).toBe(MAX_ANSWER_CHARS);
  });

  it("locks answers after submit", () => {
    store.save(makeQuiz());
    store.setAnswer("call_1", "q1", "first");
    store.setStatus("call_1", "submitted");
    store.setAnswer("call_1", "q1", "changed");
    expect(store.get("call_1")?.answers.q1).toBe("first");
    expect(store.get("call_1")?.submittedAt).toBeTypeOf("number");
  });

  it("ignores unknown questions, survives corrupted JSON, deletes by conversation and clears", () => {
    store.save(makeQuiz());
    store.setAnswer("call_1", "q99", "x");
    expect(store.get("call_1")?.answers).toEqual({});
    store.save(makeQuiz({ id: "call_2", conversationId: "c2" }));
    store.deleteByConversation("c1");
    expect(store.list().map((q) => q.id)).toEqual(["call_2"]);
    store.clearAll();
    expect(store.list()).toEqual([]);
    storage.setItem(QUIZ_STORAGE_KEY, "{oops");
    expect(store.list()).toEqual([]);
  });
});

describe("create_quiz tool", () => {
  beforeEach(() => installWindowStorage());

  const args = { title: "Backend quiz", role: "Backend developer", questions: [open(1), open(2), open(3)] };

  it("is a read tool that saves the quiz keyed by the tool call id and hides the rubric from the result", async () => {
    const tool = defaultToolRegistry.get("create_quiz");
    expect(tool?.risk).toBe("read");
    expect(tool?.runsOn).toBe("client");
    const out = await defaultToolRegistry.execute("create_quiz", args, { toolCallId: "call_x", conversationId: "c1", lastUserText: "Quiz me please" });
    expect(out.success).toBe(true);
    expect(out.result).toMatchObject({ quizId: "call_x", questionCount: 3, status: "shown_to_user" });
    expect(JSON.stringify(out.result)).not.toContain("Key points");
    const saved = quizStore.get("call_x");
    expect(saved?.status).toBe("open");
    expect(saved?.questions.map((q) => q.id)).toEqual(["q1", "q2", "q3"]);
  });

  it("opens as offered when the user did not ask for a quiz", async () => {
    await defaultToolRegistry.execute("create_quiz", args, { toolCallId: "call_y", conversationId: "c1", lastUserText: "What does this posting mean?" });
    expect(quizStore.get("call_y")?.status).toBe("offered");
  });

  it("keeps only sources the agent may read here, with titles from the store", async () => {
    const res = sourceStore.save({ kind: "job_posting", title: "Real posting", origin: { type: "paste" }, text: "t" });
    if (!res.ok) throw new Error();
    sourceStore.setAttached("c1", res.source.id, true);
    const unattached = sourceStore.save({ kind: "note", title: "Not attached", origin: { type: "paste" }, text: "u" });
    if (!unattached.ok) throw new Error();
    await defaultToolRegistry.execute("create_quiz", { ...args, sourceIds: [res.source.id, unattached.source.id, "src_fake", "profile"] }, { toolCallId: "call_z", conversationId: "c1", lastUserText: "quiz" });
    expect(quizStore.get("call_z")?.sources).toEqual([{ id: res.source.id, title: "Real posting" }]);
  });

  it("returns an error result for invalid arguments", async () => {
    const out = await defaultToolRegistry.execute("create_quiz", { ...args, questions: [open(1)] }, { toolCallId: "c", conversationId: "c1" });
    expect(out.success).toBe(false);
    expect(out.error).toMatch(/at least 3/);
  });

  it("detects quiz requests in several languages", () => {
    expect(userAskedForQuiz("Quiz me on React")).toBe(true);
    expect(userAskedForQuiz("Зроби мені тест для цієї вакансії")).toBe(true);
    expect(userAskedForQuiz("Протестуй мене")).toBe(true);
    expect(userAskedForQuiz("Explain the posting")).toBe(false);
  });
});

describe("evaluation request and messages", () => {
  it("sends ordered question/answer pairs, no history, and a source summary", () => {
    const quiz = makeQuiz({ answers: { q2: "Y answer" }, sources: [{ id: "src_a", title: "Posting" }] });
    const req = buildEvaluationRequest(quiz, "m", (id) =>
      id === "src_a" ? { id, kind: "job_posting", title: "Posting", origin: { type: "paste" }, text: "Needs Node", createdAt: 0 } : null
    );
    expect(req.answers).toEqual([
      { questionId: "q1", question: "Explain X?", answer: "" },
      { questionId: "q2", question: "Explain Y?", answer: "Y answer" },
    ]);
    expect(req.sourceSummary).toContain("Needs Node");
    expect(Object.keys(req)).not.toContain("messages");
  });

  it("summarises answers and results as chat text", () => {
    const quiz = makeQuiz({ answers: { q1: "X answer" } });
    expect(answersToUserMessage(quiz)).toContain("(skipped)");
    const md = resultToMarkdown(quiz, {
      overallScore: 30,
      summary: "Sum",
      items: [
        { questionId: "q1", verdict: "partial", score: 6, feedback: "fb", modelAnswer: "ma" },
        { questionId: "q2", verdict: "skipped", score: 0, feedback: "", modelAnswer: "ma2" },
      ],
      weakTopics: ["X"],
    });
    expect(md).toContain("30/100");
    expect(md).toContain("Partial, 6/10");
    expect(md).toContain("Topics to work on");
  });
});

describe("questions about the posting itself", () => {
  it.each([
    "What education should you have for this position?",
    "Which tools are listed in the job description?",
    "What is required for this role according to the vacancy?",
    "What degree do you need for this job?",
    "Яка освіта має бути для цієї посади?",
    "Які навички вказані у вакансії?",
    "Какое образование нужно для этой должности?",
  ])("rejects: %s", (prompt) => {
    const res = CreateQuizArgsSchema.safeParse({
      title: "Backend quiz",
      role: "Backend developer",
      questions: [open(1), open(2), { prompt, type: "open", rubric: "r r r r r" }],
    });
    expect(res.success).toBe(false);
    if (!res.success) expect(res.error.issues[0].message).toMatch(/asks about the posting itself/);
  });

  it.each([
    "A query on a 10M-row orders table takes 8 seconds. How would you find and fix the cause?",
    "Explain the difference between a process and a thread.",
    "How would you design pagination for a REST API that lists orders?",
    "Your team will miss a deadline. What do you tell the client, and when?",
    "Як би ви зменшили розмір Docker-образу для Node.js застосунку?",
    "Which index would you add to speed up this query, and what does it cost on writes?",
  ])("accepts a job-skill question: %s", (prompt) => {
    const res = CreateQuizArgsSchema.safeParse({
      title: "Backend quiz",
      role: "Backend developer",
      questions: [open(1), open(2), { prompt, type: "open", rubric: "r r r r r" }],
    });
    expect(res.success).toBe(true);
  });
});
