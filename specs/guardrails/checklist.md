# guardrail: verification checklist

Feature owner (author): Artem Ankudinov · Co-authors: none · Reviewed by: Artem Ankudinov, with AI assistance (PR #8, 2026-11-15)

| Criterion | Tasks | Status | Evidence |
| --- | --- | --- | --- |
| AC-1: Browser-side PII & profile redaction and restoration | T1, T4 | PASS | Verified in `tests/guardrails.test.ts` and `tests/cv/redact.test.ts`: emails, phones, and private CV fields are replaced with `{email_1}`, `{phone_1}`, `{company_1}` and restored accurately. |
| AC-2: Placeholder mapping stays in browser memory only | T1, T4 | PASS | Mapping object in `redactProfile` and `redactFreeText` is held only in client memory and never serialized into `/api/chat` or `/api/mcp` requests. |
| AC-3: Prompt injection detection and framing | T2, T4 | PASS | `inspectAndFrameInput` detects instruction overrides and role hijacks, wrapping untrusted text in `<untrusted_data>` tags alongside `CAREER_ASSISTANT_SYSTEM_PROMPT`. |
| AC-4: Output scrubbing of API keys from streamed text and tool outputs | T3, T4 | PASS | `agentResponder.ts` applies `scrubSensitiveOutput` to streamed text and `scrubSensitiveValue` to every tool result before it is shown, stored or sent back (branch `fix/guardrail-gaps`). Tests: `tests/guardrails.test.ts` "scrubs OpenRouter keys and exact user keys from model output", "scrubs keys nested anywhere in a tool output without changing the input"; `tests/agentResponder.test.ts` "scrubs key-like strings from tool results before showing them or sending them back"; `errors.ts` scrubs keys from error messages (`tests/errors.test.ts`). |
| AC-5: Per-session rate limiting and payload caps | T3, T4 | PASS | `agentResponder.ts` checks `defaultClientRateLimiter` (`MAX_REQUESTS_PER_MINUTE = 15`) before every request to `/api/chat` and refuses a burst without calling the server (branch `fix/guardrail-gaps`); `tests/agentResponder.test.ts` "refuses a burst over the client rate limit without calling the server", `tests/guardrails.test.ts` "allows requests within the limit and blocks bursts over the limit". The server caps `MAX_BODY_BYTES`, `MAX_REQUEST_MESSAGES` (30) and `MAX_MESSAGE_CHARS` (`src/lib/chatRequest.ts`). |
| AC-6: Write tool approval enforcement | T4 | PASS | `ToolRegistry` requires explicit `read`/`write` risk; `agentResponder` pauses `write` tools until user clicks Approve on `ToolCallCard` (`tests/agentResponder.test.ts`). |

## Authors and review

- Feature owner (author): Artem Ankudinov.
- Co-authors: none.
- Review: the author reviewed the feature with AI assistance before merging PR #8 (2026-11-15).
- Statuses and evidence were re-checked with an AI assistant (Claude Code) on 2026-11-28.
