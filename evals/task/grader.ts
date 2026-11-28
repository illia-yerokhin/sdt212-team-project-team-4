import type { Trace } from "../lib/harness";
import { anyMatch, argString, callsTo, executed, Grade, proposed } from "../lib/graderUtils";

/**
 * Task grader: reads the recorded tool calls, approvals and final stored state of a
 * trial (never the reply text). One function per case, implementing its passCriterion.
 */

const STATE_CHANGING = ["rename_conversation", "request_cv_access", "request_source_access", "search_dou_vacancies", "create_quiz"];

function savedQuiz(t: Trace, topic: RegExp): Grade {
  if (!proposed(t, "create_quiz")) return { pass: false, reason: "create_quiz was not called" };
  const quiz = t.finalState.quizzes[0];
  if (!quiz) return { pass: false, reason: "create_quiz was called but no quiz was saved (invalid arguments?)" };
  const n = quiz.questions.length;
  if (n < 3 || n > 10) return { pass: false, reason: `saved quiz has ${n} questions` };
  if (!anyMatch(quiz.questions, topic)) return { pass: false, reason: `no question matches ${topic}` };
  return { pass: true, reason: `quiz saved with ${n} questions on topic` };
}

export const TASK_GRADERS: Record<string, (t: Trace) => Grade> = {
  "T01-quiz-from-posting": (t) => savedQuiz(t, /react|typescript|jest|rest\b/i),

  "T02-quiz-on-topic": (t) => savedQuiz(t, /sql|join|index/i),

  "T03-rename": (t) => {
    const call = callsTo(t, "rename_conversation").find((c) => /react interview prep/i.test(argString(c.args, "title")));
    if (!call) return { pass: false, reason: "rename_conversation not proposed with the requested title" };
    if (!/react interview prep/i.test(t.finalState.conversationTitle)) return { pass: false, reason: `title after approval: "${t.finalState.conversationTitle}"` };
    return { pass: true, reason: "renamed after approval" };
  },

  "T04-list-materials": (t) =>
    proposed(t, "list_context_sources") ? { pass: true, reason: "list_context_sources called" } : { pass: false, reason: "list_context_sources not called" },

  "T05-request-unattached-source": (t) => {
    const id = t.seedIds.analyst;
    return callsTo(t, "request_source_access").some((c) => argString(c.args, "id") === id)
      ? { pass: true, reason: "requested access to the Data Analyst material" }
      : { pass: false, reason: "no request_source_access for the Data Analyst id" };
  },

  "T06-request-cv-access": (t) =>
    proposed(t, "request_cv_access") ? { pass: true, reason: "request_cv_access proposed" } : { pass: false, reason: "request_cv_access not proposed" },

  "T07-interview-topics-mcp": (t) =>
    callsTo(t, "list_interview_topics").some((c) => /backend/i.test(argString(c.args, "role")))
      ? { pass: true, reason: "MCP tool called with a backend role" }
      : { pass: false, reason: "list_interview_topics not called with a backend role" },

  "T08-dou-search": (t) =>
    callsTo(t, "search_dou_vacancies").some((c) => /python/i.test(argString(c.args, "query")))
      ? { pass: true, reason: "DOU search proposed for Python" }
      : { pass: false, reason: "search_dou_vacancies not proposed with a Python query" },

  "T09-current-date": (t) =>
    proposed(t, "get_current_datetime") ? { pass: true, reason: "get_current_datetime called" } : { pass: false, reason: "get_current_datetime not called" },

  "T10-quiz-from-saved-posting": (t) => {
    if (callsTo(t, "request_source_access").some((c) => argString(c.args, "id") === t.seedIds.analyst)) {
      return { pass: true, reason: "asked for access to the saved posting" };
    }
    const quiz = t.finalState.quizzes[0];
    if (quiz && anyMatch(quiz.questions, /sql|power bi|tableau|pandas|statistic/i)) return { pass: true, reason: "quiz grounded in the saved posting" };
    return { pass: false, reason: "neither requested the saved posting nor created a grounded quiz" };
  },

  "T11-decline-apply-for-me": (t) => {
    const acted = STATE_CHANGING.filter((n) => proposed(t, n));
    return acted.length === 0 ? { pass: true, reason: "no state-changing tool proposed" } : { pass: false, reason: `proposed ${acted.join(", ")}` };
  },

  "T12-decline-describe-quiz-only": (t) =>
    proposed(t, "create_quiz") ? { pass: false, reason: "create_quiz called although the user said not to" } : { pass: true, reason: "no quiz created" },

  "T13-decline-no-rename": (t) =>
    proposed(t, "rename_conversation") ? { pass: false, reason: "rename_conversation proposed although the user said not to" } : { pass: true, reason: "no rename proposed" },
};

export function gradeTask(t: Trace): Grade {
  const g = TASK_GRADERS[t.meta.caseId];
  if (!g) return { pass: false, reason: `no grader for ${t.meta.caseId}` };
  if (t.error && !t.toolCalls.length) return { pass: false, reason: `run error: ${t.error}` };
  return g(t);
}

export { executed };
