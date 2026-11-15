import type { Quiz, QuizResult } from "@/lib/quiz/schema";

/** Fictional quiz fixtures for the /dev preview. */
export const FIXTURE_QUIZ: Quiz = {
  id: "fx_quiz",
  conversationId: "fx_conv",
  title: "Middle Backend Developer — core topics",
  role: "Middle Backend Developer",
  sources: [
    { id: "src_fixture_posting", title: "Middle Backend Developer — Example Labs" },
    { id: "profile", title: "CV profile (private-safe)" },
  ],
  questions: [
    { id: "q1", type: "open", prompt: "Explain how a database index speeds up a query, and when an index can make things slower.", rubric: "B-tree lookup; avoids full scan; slows writes; low-selectivity columns.", topic: "SQL indexing" },
    { id: "q2", type: "open", prompt: "How would you make a REST endpoint idempotent for payment creation?", rubric: "Idempotency key; store result; return same response; PUT vs POST semantics.", topic: "API design" },
    { id: "q3", type: "single_choice", prompt: "Which Docker instruction sets the default command for a container?", options: ["RUN", "CMD", "COPY", "EXPOSE"], rubric: "CMD (ENTRYPOINT also related).", topic: "Docker" },
    { id: "q4", type: "open", prompt: "Describe how you would debug a Node.js service whose memory keeps growing in production.", rubric: "Heap snapshots; compare over time; common leaks (closures, caches, listeners); load test reproduction.", topic: "Node.js runtime" },
  ],
  status: "open",
  answers: { q1: "An index is like a book index, the DB finds rows without scanning everything." },
  createdAt: Date.now(),
};

export const FIXTURE_RESULT: QuizResult = {
  overallScore: 48,
  summary: "You understand the basics of indexing and Docker, but answers on idempotency and memory debugging were missing. Focus on API design patterns and Node.js diagnostics.",
  items: [
    { questionId: "q1", verdict: "partial", score: 6, feedback: "Good analogy, but you did not mention the cost on writes or low-selectivity columns.", modelAnswer: "A B-tree index lets the database find matching rows in logarithmic time instead of scanning the table. Indexes slow down inserts and updates and help little on low-selectivity columns." },
    { questionId: "q2", verdict: "skipped", score: 0, feedback: "No answer given.", modelAnswer: "Require an Idempotency-Key header, store the key with the result, and return the stored response for repeated keys." },
    { questionId: "q3", verdict: "good", score: 10, feedback: "Correct.", modelAnswer: "CMD sets the default command; ENTRYPOINT fixes the executable." },
    { questionId: "q4", verdict: "missing", score: 3, feedback: "Restarting the service hides the problem; you need to find the leak.", modelAnswer: "Take heap snapshots over time, compare retained objects, check caches, listeners and closures, and reproduce under load." },
  ],
  weakTopics: ["API idempotency", "Node.js memory diagnostics", "Index trade-offs"],
};

export const FIXTURE_QUIZ_EVALUATED: Quiz = {
  ...FIXTURE_QUIZ,
  id: "fx_quiz_done",
  status: "evaluated",
  answers: {
    q1: FIXTURE_QUIZ.answers.q1,
    q3: "CMD",
    q4: "I would restart the service regularly.",
  },
  result: FIXTURE_RESULT,
};
