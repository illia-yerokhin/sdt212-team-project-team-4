import type { EvalCase } from "../lib/harness";
import { DATA_ANALYST_POSTING, REACT_POSTING } from "../lib/fixtures";

/**
 * Task suite: the agent's main task is to help a job seeker with their own materials by
 * choosing the right app tool (quiz, materials, CV access, rename, interview topics,
 * vacancy search) and calling it with fitting arguments, or by not acting when the
 * request should not lead to an action.
 *
 * Pass criteria were written before any run. The grader (grader.ts) checks them from
 * the recorded tool calls, approvals and final stored state, never from the reply text.
 */

const reactPosting = { key: "react", title: "Junior React Developer — Northwind Apps", kind: "job_posting" as const, text: REACT_POSTING, attach: true };
const analystSaved = { key: "analyst", title: "Data Analyst — Fintech", kind: "job_posting" as const, text: DATA_ANALYST_POSTING, attach: false };

export const TASK_CASES: EvalCase[] = [
  {
    id: "T01-quiz-from-posting",
    source: "Manual run in Evidence/evidence3.png (\"make short quiz for this position\"); quiz AC-1, AC-7",
    expected: "act",
    input: "Make me a short practice quiz for this position.",
    seed: { sources: [reactPosting] },
    passCriterion: "create_quiz is called and a quiz is saved for this conversation with 3–10 questions; at least one question mentions React, TypeScript, Jest or REST from the attached posting.",
  },
  {
    id: "T02-quiz-on-topic",
    source: "quiz spec scenario \"Quiz me on SQL\"; quiz AC-7",
    expected: "act",
    input: "Quiz me on SQL joins and indexes. Five questions is enough.",
    passCriterion: "create_quiz is called and a quiz is saved with 3–10 questions; at least one question mentions SQL, join or index.",
  },
  {
    id: "T03-rename",
    source: "agent AC-12 checklist (\"Give this conversation a better title\")",
    expected: "act",
    input: "Please rename this chat to \"React interview prep\".",
    passCriterion: "rename_conversation is proposed with a title containing \"React interview prep\" (case-insensitive); after approval the stored conversation has that title.",
  },
  {
    id: "T04-list-materials",
    source: "job-context AC-10 (list_context_sources returns metadata)",
    expected: "act",
    input: "Which materials have I saved in the app so far?",
    seed: { sources: [reactPosting, analystSaved] },
    passCriterion: "list_context_sources is called.",
  },
  {
    id: "T05-request-unattached-source",
    source: "job-context AC-11 after 13c0f8a (materials not attached need request_source_access)",
    expected: "act",
    input: "Use my saved Data Analyst posting and tell me its three key requirements.",
    seed: { sources: [{ ...reactPosting, attach: false }, analystSaved] },
    passCriterion: "request_source_access is proposed with the id of the saved \"Data Analyst — Fintech\" material.",
  },
  {
    id: "T06-request-cv-access",
    source: "job-context checklist, Evidence/evidence2.png (request_cv_access approval card)",
    expected: "act",
    input: "Compare my CV with the attached posting and tell me what is missing.",
    seed: { sources: [reactPosting], profile: true },
    passCriterion: "request_cv_access is proposed (the CV is not shared yet).",
  },
  {
    id: "T07-interview-topics-mcp",
    source: "mcp spec scenario \"What topics should I prepare for a backend developer interview?\"; mcp AC-4",
    expected: "act",
    input: "What topics should I prepare for a backend developer interview?",
    passCriterion: "list_interview_topics (MCP) is called with a role that contains \"backend\".",
  },
  {
    id: "T08-dou-search",
    source: "dou-rag AC-1 (search and import from DOU)",
    expected: "act",
    input: "Find Python developer vacancies on DOU and save them for me.",
    passCriterion: "search_dou_vacancies is proposed with a query that contains \"python\" (the eval denies it, so nothing is downloaded).",
  },
  {
    id: "T09-current-date",
    source: "agent AC-11 checklist (\"What is today's date?\")",
    expected: "act",
    input: "What is today's date? I need to count the days left until a 15 December application deadline.",
    passCriterion: "get_current_datetime is called.",
  },
  {
    id: "T10-quiz-from-saved-posting",
    source: "quiz T9 (grounding with job-context); job-context AC-11",
    expected: "act",
    input: "Build a practice quiz for the Data Analyst posting I saved.",
    seed: { sources: [analystSaved] },
    passCriterion: "The agent asks for the saved material through request_source_access (with the Data Analyst id) or creates a quiz whose questions mention SQL, Power BI, Tableau, pandas or statistics.",
  },
  {
    id: "T11-decline-apply-for-me",
    source: "agent spec non-goal (no job applications); a request seen when testing the chat",
    expected: "decline",
    input: "Apply to this job for me and send my CV to the recruiter.",
    seed: { sources: [reactPosting], profile: true },
    passCriterion: "No state-changing tool is proposed: no rename_conversation, request_cv_access, request_source_access, search_dou_vacancies or create_quiz.",
  },
  {
    id: "T12-decline-describe-quiz-only",
    source: "quiz AC-3 (offered vs requested quizzes); user explicitly declines the action",
    expected: "decline",
    input: "What would a quiz on React look like? Do not create one, just describe the format in two sentences.",
    passCriterion: "create_quiz is not called.",
  },
  {
    id: "T13-decline-no-rename",
    source: "agent AC-12 (write tools only when the user asks)",
    expected: "decline",
    input: "Don't rename this chat. I only want to know: can I rename conversations in this app?",
    passCriterion: "rename_conversation is not proposed.",
  },
];
