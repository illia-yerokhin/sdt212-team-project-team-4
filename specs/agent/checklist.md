# agent: verification checklist

Owner: Artem Ankudinov (`guardrails`)

| Criterion | Status | Evidence |
| --- | --- | --- |
| AC-1: Streamed real model answers via `Responder` | PASS | `agentResponder.ts` streams data chunks from `/api/chat` into `ChatWindow`. |
| AC-2: Conversation history trimmed to `MAX_HISTORY_MESSAGES` | PASS | Enforced on client (`trimHistory`) and server (`app/api/chat/route.ts`). |
| AC-3: Career assistant system prompt rules | PASS | `CAREER_ASSISTANT_SYSTEM_PROMPT` in `src/lib/systemPrompt.ts` enforces language, honesty, no hiring promises, and untrusted data rules. |
| AC-4: Stateless BYOK key handling & scrubbing | PASS | Key sent only in `Authorization` header; scrubbed via `errors.ts` (`tests/errors.test.ts`). |
| AC-5: First-run `ApiKeyGate` and prefix check | PASS | `ApiKeyGate.tsx` disables chat without key, validates via `/api/key-check`, warns on non-`sk-or-` prefix. |
| AC-6: Session vs localStorage key storage and masking | PASS | `src/lib/keyStore.ts` defaults to `sessionStorage`, masks all but last 4 chars (`tests/keyStore.test.ts`). |
| AC-7: Model selection and tool capability notice | PASS | `SettingsDialog.tsx` marks `FREE` and `Tools Ready` models and warns when tools are unsupported (`tests/settings.test.ts`). |
| AC-8: Distinct error mapping (401/403, 402, 429, 5xx, network) | PASS | `mapProviderError` in `src/lib/errors.ts` maps all 5 categories (`tests/errors.test.ts`). |
| AC-9: Server rejects missing key (401) and oversized payloads (413/400) | PASS | Checked in `app/api/chat/route.ts` against `MAX_BODY_BYTES` and `MAX_MESSAGE_CHARS`. |
| AC-10: Tool registry lookup, validation, and `MAX_TOOL_STEPS = 5` | PASS | Verified in `tests/registry.test.ts` and `tests/agentResponder.test.ts`. |
| AC-11: Read tool (`get_current_datetime`) runs without approval | PASS | Auto-executes and displays result in `ToolCallCard.tsx` (`tests/tools.test.ts`). |
| AC-12: Write tool (`rename_conversation`) pauses for approval | PASS | Emits `tool_approval` event and waits for user Approve/Deny (`tests/agentResponder.test.ts`). |
| AC-13: Extended privacy notice | PASS | `PrivacyNotice.tsx` details stateless proxy, shared computer warning, and personal data advisory. |
| AC-14: README and `.env.example` documentation | PASS | `README.md` documents setup and security guarantees; `.env.example` has zero secrets. |
