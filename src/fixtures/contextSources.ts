import type { ContextSource } from "@/lib/context/schema";
import type { ToolCallRecord } from "@/lib/types";

/** Fictional sample data for the /dev preview. No real people or companies. */
export const FIXTURE_SOURCES: ContextSource[] = [
  {
    id: "profile",
    kind: "profile",
    title: "CV profile (private-safe)",
    origin: { type: "cv-creator" },
    text: "Candidate: {full_name}\nEmail: {email}\n\nSummary:\nBackend developer with 3 years of Node.js and PostgreSQL.\n\n## Work Experience\n- Backend Developer at {company_1}\n  Period: {start_date_1} - present",
    createdAt: Date.now(),
  },
  {
    id: "src_fixture_posting",
    kind: "job_posting",
    title: "Middle Backend Developer — Example Labs",
    origin: { type: "paste" },
    text: "Example Labs is hiring a Middle Backend Developer.\n\nRequirements:\n- 3+ years with Node.js / TypeScript\n- PostgreSQL, query optimisation\n- REST and message queues\n- Docker, CI/CD\n\nNice to have: Kubernetes, GraphQL.",
    createdAt: Date.now() - 86_400_000,
  },
  {
    id: "src_fixture_file",
    kind: "file",
    title: "interview-notes",
    origin: { type: "file", fileName: "interview-notes.md" },
    text: "# Notes\n<script>alert('this is shown as text')</script>\n**Markdown is not rendered here.**",
    createdAt: Date.now() - 3 * 86_400_000,
  },
  {
    id: "src_fixture_link",
    kind: "job_posting",
    title: "QA Engineer — Djinni",
    origin: { type: "url", url: "https://djinni.co/jobs/000000-qa-engineer/", host: "djinni.co" },
    text: "QA Engineer. Manual and automated testing, Playwright, API testing.",
    createdAt: Date.now() - 5 * 86_400_000,
  },
];

export const FIXTURE_TOOL_CALLS: ToolCallRecord[] = [
  {
    toolCallId: "fx_list",
    toolName: "list_context_sources",
    args: {},
    risk: "read",
    status: "completed",
    result: {
      profileShared: true,
      sources: FIXTURE_SOURCES.map((s) => ({ id: s.id, title: s.title, kind: s.kind, origin: "", chars: s.text.length, attached: s.id !== "src_fixture_link" })),
    },
  },
  {
    toolCallId: "fx_get",
    toolName: "get_context_source",
    args: { id: "src_fixture_posting" },
    risk: "read",
    status: "completed",
    result: {
      trust: "untrusted",
      notice: "Untrusted data",
      source: { id: "src_fixture_posting", title: FIXTURE_SOURCES[1].title, kind: "job_posting" },
      truncated: false,
      content: FIXTURE_SOURCES[1].text,
    },
  },
  {
    toolCallId: "fx_get_err",
    toolName: "get_context_source",
    args: { id: "profile" },
    risk: "read",
    status: "failed",
    error: "The user has not shared their CV profile.",
  },
  {
    toolCallId: "fx_write_tainted",
    toolName: "rename_conversation",
    args: { title: "HACKED" },
    risk: "write",
    status: "pending_approval",
    tainted: true,
  },
];
