# mcp: verification checklist

Feature owner (author): Kyrylo Kolomiiets · Co-authors: Illia Yerokhin · Reviewed by: Kyrylo Kolomiiets, with AI assistance; co-author Illia Yerokhin took part (PRs #4 to #7, 2026-11-15)

Checked on `03735b6` (2026-11-28).

| Criterion | Tasks | Status | Evidence |
| --- | --- | --- | --- |
| AC-1: In-app MCP server at `/api/mcp` exposes the `read` tool `list_interview_topics(role)` returning a fixed list | T1, T4 | PASS | `curl` `tools/list` on `/api/mcp` returns `list_interview_topics` with `readOnlyHint: true`; `tools/call` with `{"role":"backend developer"}` returns the fixed topic list. The server also lists `fetch_job_posting` (added later by `job-context` T9a); it is not in the allowlist, so the agent never gets it. |
| AC-2: The client connects only to allowlisted servers | T2, T3, T4 | PASS | `src/lib/mcp/config.ts` allows one server; `tests/mcpClient.test.ts` "rejects a server that is not allowlisted" and "rejects server URLs that do not use HTTP or HTTPS". |
| AC-3: Discovered tools are registered with `source: mcp`; approval by default unless marked `read` | T2, T3, T4 | PASS | `tests/mcpClient.test.ts` "discovers allowed tools and maps their registry metadata", "excludes tools that are not allowlisted", "rejects a discovered tool that collides with a local tool"; `getMcpToolRisk` returns `write` for anything not marked `read`. |
| AC-4: The agent can call `list_interview_topics` and use the result; server text is treated as data | T4 | PASS (model-dependent) | `/api/chat` adds discovered MCP tools to the tool set next to attached materials (`tests/chatRoute.test.ts`); MCP results go back as tool messages, not `system`. Live run in the task suite (case T07): with qwen2.5:3b the agent called `list_interview_topics` with a backend role and used the topics in its answer in 3 of 3 trials (`evals/task/runs/baseline/`); qwen2.5:7b answered from its own knowledge instead (0 of 3, `evals/task/runs/candidate/`). |
| AC-5: The MCP request carries no API key and no conversation content beyond the tool's arguments | T3, T4 | PASS | `tests/mcpClient.test.ts` "executes an adapted tool using only its arguments"; the client is built without the user's `Authorization` header. |

## Authors and review

- Feature owner (author): Kyrylo Kolomiiets.
- Co-authors (other members whose code or checks are part of this feature):
  - Illia Yerokhin: `fetch_job_posting` on `/api/mcp` for `job-context` T9a (`e2c0e9c`)
- Review: the author reviewed the feature with AI assistance before merging PRs #4 to #7 (2026-11-15); the co-author (Illia Yerokhin) took part in the review.
- Statuses and evidence were re-checked with an AI assistant (Claude Code) on 2026-11-28.
