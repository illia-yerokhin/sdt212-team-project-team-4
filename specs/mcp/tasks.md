# mcp: tasks

> Status: all tasks done (Kyrylo Kolomiiets, PRs #4 to #7). The live-model check of T4 was run in `evals/task/` (case T07).

### T1: Demo MCP server

- Task: Build the in-app MCP server with the one read tool.
- Serves: AC-1
- Owner: MCP
- After: none
- Files in scope: `app/api/mcp/route.ts`
- Check: an MCP inspector or a `curl` request lists one tool, `list_interview_topics`, and calling it with a role returns a list.
- Status: done. `curl` on 2026-11-28 against `/api/mcp`: `tools/list` returns `list_interview_topics` (`readOnlyHint: true`) and calling it with `backend developer` returns the fixed topic list. The server also lists `fetch_job_posting`, added later by `job-context` T9a; the allowlist keeps it away from the agent. See `checklist.md` AC-1.

### T2: Allowlist configuration

- Task: Define the allowlist of servers and the per-tool risk overrides.
- Serves: AC-2, AC-3
- Owner: guardrails
- After: none
- Files in scope: `src/lib/mcp/config.ts`
- Check: reading the file shows one allowed server and one tool marked `read`; the default for any other tool is approval.
- Status: done. `src/lib/mcp/config.ts` allows one server with one tool marked `read`; `getMcpToolRisk` returns `write` (approval) for anything else. See `checklist.md` AC-2, AC-3.

### T3: MCP client adapter

- Task: Connect to allowlisted servers, list their tools and wrap them as registry entries.
- Serves: AC-2, AC-3, AC-5
- Owner: MCP
- After: T1, T2
- Files in scope: `src/lib/mcp/client.ts`, `tests/mcpClient.test.ts`
- Check: `npm test` passes: the demo tool is returned with `source: mcp` and risk `read`; a server outside the allowlist is refused; a name clash with an existing tool is rejected; no key or history is sent in the request.
- Status: done. `tests/mcpClient.test.ts` (12 tests: `source: mcp` and `read` risk, unknown server refused, non-HTTP URL refused, name clash rejected, only tool arguments sent) passes. See `checklist.md` AC-2, AC-3, AC-5.

### T4: Connect to the chat loop and verify

- Task: Add the MCP tools to the tool definitions in `/api/chat`, and check AC-1 to AC-5.
- Serves: AC-1 to AC-5
- Owner: MCP (reviewer: guardrails)
- After: T3
- Files in scope: `app/api/chat/route.ts` (agree the edit with the `agent` owner), `specs/mcp/checklist.md`
- Check: asking for interview topics for a role makes the agent call `list_interview_topics` and use the result; the call is visible in the chat; results recorded in the checklist.
- Status: done. `/api/chat` merges discovered MCP tools into the tool set (`tests/chatRoute.test.ts`); results recorded in `checklist.md`. Live run in the task suite (case T07): with qwen2.5:3b the agent called `list_interview_topics` with a backend role and used the topics in its answer in 3 of 3 trials (`evals/task/runs/baseline/`); qwen2.5:7b answered from its own knowledge instead (0 of 3, `evals/task/runs/candidate/`).

## Layers

- Layer 1: T1, T2.
- Layer 2: T3.
- Layer 3: T4.
- Can run in parallel: T1 and T2 (separate files).

## Working rules

- One branch per task: `feature/mcp-T<number>`, merged through a pull request with a reviewer.
- Work only in the files listed in your task's "Files in scope". If you need to touch someone else's file, agree on it in the team chat first.
- A task is done when its check passes, not when the code is written.
- Never paste a real API key into the repository, issues, pull requests or chat screenshots.
