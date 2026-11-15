# guardrail: verification checklist

Owner: Artem Ankudinov (`guardrails`)

| Criterion | Status | Evidence |
| --- | --- | --- |
| AC-1: Browser-side PII & profile redaction and restoration | PASS | Verified in `tests/guardrails.test.ts` and `tests/cv/redact.test.ts`: emails, phones, and private CV fields are replaced with `{email_1}`, `{phone_1}`, `{company_1}` and restored accurately. |
| AC-2: Placeholder mapping stays in browser memory only | PASS | Mapping object in `redactProfile` and `redactFreeText` is held only in client memory and never serialized into `/api/chat` or `/api/mcp` requests. |
| AC-3: Prompt injection detection and framing | PASS | `inspectAndFrameInput` detects instruction overrides and role hijacks, wrapping untrusted text in `<untrusted_data>` tags alongside `CAREER_ASSISTANT_SYSTEM_PROMPT`. |
| AC-4: Output scrubbing of API keys | PASS | `scrubSensitiveOutput` and `errors.ts` scrub `sk-or-*` and `Bearer` tokens; verified in `tests/guardrails.test.ts` and `tests/errors.test.ts`. |
| AC-5: Per-session rate limiting and payload caps | PASS | `SlidingWindowRateLimiter` caps client bursts (`MAX_REQUESTS_PER_MINUTE = 15`), and `/api/chat` enforces `MAX_BODY_BYTES`, `MAX_MESSAGE_CHARS`, and `MAX_HISTORY_MESSAGES`. |
| AC-6: Write tool approval enforcement | PASS | `ToolRegistry` requires explicit `read`/`write` risk; `agentResponder` pauses `write` tools until user clicks Approve on `ToolCallCard` (`tests/agentResponder.test.ts`). |
