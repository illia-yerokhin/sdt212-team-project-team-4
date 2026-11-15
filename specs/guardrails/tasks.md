# guardrail: tasks

### T1: Free-text PII and profile redaction

- Task: Implement `redactFreeText` and `restoreFreeText` combining CV profile private fields with email and phone detection.
- Serves: AC-1, AC-2
- Owner: Artem Ankudinov (guardrails)
- After: `local-cv-creator` T3
- Files in scope: `src/lib/guardrails/piiRedactor.ts`, `tests/guardrails.test.ts`
- Check: `npm test` passes: emails, phone numbers, and private profile values are replaced with `{email_1}`, `{phone_1}`, etc., year ranges like `2021-2024` are untouched, and restoration recovers the original string.

### T2: Prompt injection detector and untrusted data framing

- Task: Implement `inspectAndFrameInput` for user messages and vacancy text.
- Serves: AC-3
- Owner: Artem Ankudinov (guardrails)
- After: none
- Files in scope: `src/lib/guardrails/injectionGuard.ts`, `tests/guardrails.test.ts`
- Check: `npm test` passes: inputs containing "ignore previous instructions" or system role overrides are flagged and safely wrapped in `<untrusted_data>` delimiters.

### T3: Output secret scrubber and rate limiter

- Task: Implement `scrubSensitiveOutput` to redact leaked API keys in model responses, and `SlidingWindowRateLimiter` to cap burst requests.
- Serves: AC-4, AC-5
- Owner: Artem Ankudinov (guardrails)
- After: none
- Files in scope: `src/lib/guardrails/outputGuard.ts`, `src/lib/guardrails/rateLimiter.ts`, `src/lib/guardrails/index.ts`, `tests/guardrails.test.ts`
- Check: `npm test` passes: any `sk-or-v1-...` token in output text becomes `[REDACTED]`; requests exceeding `MAX_REQUESTS_PER_MINUTE` return `allowed: false` with retry delay.

### T4: Verification against criteria

- Task: Verify AC-1 to AC-6 and record results in `specs/guardrails/checklist.md`.
- Serves: AC-1 to AC-6
- Owner: Artem Ankudinov (guardrails)
- After: T1, T2, T3
- Files in scope: `specs/guardrails/checklist.md`
- Check: `npm test` is green across all suites; checklist records pass evidence for AC-1 to AC-6.

## Layers

- Layer 1: T1, T2, T3.
- Layer 2: T4.
- Can run in parallel: T1, T2, and T3 (independent files in `src/lib/guardrails/`).
