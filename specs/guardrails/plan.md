# guardrail: technical plan

## Choices

- Browser-side PII & profile redaction: extends `redact.ts` with `redactFreeText(text, profile)` and `restoreFreeText(text, mapping)` so chat messages automatically mask private profile values plus regex-detected emails and phone numbers before leaving the browser.
- Prompt injection framing: `inspectAndFrameInput(text)` detects instruction-override patterns and wraps pasted blocks in `<untrusted_data>...</untrusted_data>` tags, reinforcing the system prompt rule.
- Output scrubbing: `scrubSensitiveOutput(text, apiKey)` strips any `sk-or-*` / `sk-*` key patterns and Bearer tokens from model outputs.
- Client rate limiter: a lightweight sliding-window counter (`SlidingWindowRateLimiter`) caps replies to `DEFAULT_MAX_REQUESTS_PER_MINUTE = 15`; `agentResponder` checks it once per reply and throws `ClientRateLimitError` when the limit is reached.
- Tests: Vitest suite in `tests/guardrails.test.ts` covering PII redaction, restoration, injection detection, output key scrubbing, and rate limiting.

## Components and filessrc/lib/guardrails/
index.ts                  # public guardrail pipeline exports
piiRedactor.ts            # redactFreeText & restoreFreeText using profile + email/phone patterns
injectionGuard.ts         # inspectAndFrameInput for prompt injection detection & framing
outputGuard.ts            # scrubSensitiveOutput for keys and unsafe tokens
rateLimiter.ts            # sliding-window request rate limiter
tests/
guardrails.test.ts        # unit tests for AC-1 to AC-6## Data flow

1. User submits a message in `ChatWindow` -> `agentResponder`.
2. `redactFreeText` replaces private profile values, emails, and phone numbers with placeholders and keeps the `mapping` in memory.
3. `inspectAndFrameInput` frames any detected prompt-injection or pasted vacancy blocks so the LLM treats them as passive data.
4. Request goes to `/api/chat`.
5. Streamed chunks pass through `scrubSensitiveOutput` and `restoreFreeText` before being yielded to the UI.

## Agent task and tools

- Agent task: answer career questions safely while respecting privacy placeholders and untrusted data boundaries.
- Tools: enforces `read` vs `write` risk boundaries in `ToolRegistry`.

## Existing constraints

- Zero cost, no external moderation APIs, stateless server route.
- Must not break Markdown formatting in `MessageBubble`.

## Risks and re-planning

- Open risk: overly aggressive phone regex might match year ranges (e.g., `2020-2024`). Mitigation: require international prefix `+` or at least 9-15 digits with standard separators, covered by unit tests.
