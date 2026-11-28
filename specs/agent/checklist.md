# agent: verification checklist

Feature owner (author): Illia Yerokhin · Co-authors: Kyrylo Kolomiiets, Artem Ankudinov, Andrii Moroz · Reviewed by: Illia Yerokhin, with AI assistance; co-authors Kyrylo Kolomiiets, Artem Ankudinov, Andrii Moroz took part (PRs #1 to #3, 2026-11-09)

| Criterion | Tasks | Status | Evidence |
| --- | --- | --- | --- |
| AC-1: Streamed real model answers via `Responder` | T6, T9, T16 | PASS | `agentResponder.ts` streams data chunks from `/api/chat` into `ChatWindow`. |
| AC-2: Conversation history trimmed to `MAX_HISTORY_MESSAGES` | T6, T9, T16 | PASS | The client trims history with `trimHistory` (`src/lib/limits.ts`, `tests/limits.test.ts`); the server rejects a request with more than `MAX_REQUEST_MESSAGES` (30) messages (`src/lib/chatRequest.ts`, `tests/chatRequest.test.ts`). |
| AC-3: Career assistant system prompt rules | T2, T16 | PASS | `CAREER_ASSISTANT_SYSTEM_PROMPT` in `src/lib/systemPrompt.ts` enforces language, honesty, no hiring promises, and untrusted data rules. |
| AC-4: Stateless BYOK key handling & scrubbing | T3, T5, T6, T16 | PASS | Key sent only in `Authorization` header; scrubbed via `errors.ts` (`tests/errors.test.ts`). |
| AC-5: First-run `ApiKeyGate` and prefix check | T5, T7, T16 | PASS | `ApiKeyGate.tsx` disables chat without key, validates via `/api/key-check`, warns on non-`sk-or-` prefix. |
| AC-6: Key kept for the session by default, "Remember on this device" option, masked, "Remove key", and "Clear all data" offers to remove it | T3, T7, T8, T16 | PASS | `src/lib/keyStore.ts` defaults to `sessionStorage` and masks all but the last 4 characters (`tests/keyStore.test.ts`); Settings has "Remove key"; the "Clear all" dialog has the option "Also remove my OpenRouter API key from this browser" (`ConversationList.tsx`, branch `fix/guardrail-gaps`). |
| AC-7: Model selection and tool capability notice | T4, T8, T16 | PASS | `SettingsDialog.tsx` marks `FREE` and `Tools Ready` models and warns when tools are unsupported (`tests/settings.test.ts`). |
| AC-8: Distinct error mapping (401/403, 402, 429, 5xx, network) | T1, T5, T6, T9, T16 | PASS | `mapProviderError` in `src/lib/errors.ts` maps all 5 categories (`tests/errors.test.ts`). |
| AC-9: Server rejects missing key (401) and oversized payloads (413/400) | T6, T16 | PASS | `app/api/chat/route.ts` returns 401 without a key and 413 over `MAX_BODY_BYTES` (checked by reading the route; no test covers these two). `ChatRequestSchema` and `lastUserMessageError` in `src/lib/chatRequest.ts` reject too many messages and a last message over `MAX_MESSAGE_CHARS` plus the guardrail allowance (`tests/chatRequest.test.ts`). |
| AC-10: Tool registry lookup, validation, and `MAX_TOOL_STEPS = 5` | T10, T11, T12, T14, T16 | PASS | Verified in `tests/registry.test.ts` and `tests/agentResponder.test.ts`. |
| AC-11: Read tool (`get_current_datetime`) runs without approval | T11, T13, T14, T16 | PASS | Auto-executes and displays result in `ToolCallCard.tsx` (`tests/tools.test.ts`). |
| AC-12: Write tool (`rename_conversation`) pauses for approval | T10, T11, T13, T14, T16 | PASS | Emits `tool_approval` and waits for Approve/Deny (`tests/agentResponder.test.ts`). A card still waiting when the page is reloaded is shown as denied and nothing runs (`src/lib/staleApprovals.ts`, `tests/staleApprovals.test.ts`, branch `fix/guardrail-gaps`). |
| AC-13: Extended privacy notice | T15, T16 | PASS | `PrivacyNotice.tsx` details stateless proxy, shared computer warning, and personal data advisory. |
| AC-14: README and `.env.example` documentation | T17, T16 | PASS | `README.md` documents setup and security guarantees; `.env.example` has zero secrets. |

## Authors and review

- Feature owner (author): Illia Yerokhin.
- Co-authors (other members whose code or checks are part of this feature):
  - Kyrylo Kolomiiets: MCP tools in the chat loop, error mapping and agent tests (`faf9fab`)
  - Artem Ankudinov: guardrails in `agentResponder.ts` and the verification checklist (`fdb14e8`)
  - Andrii Moroz: career-skill tasks in `/api/chat` and `agentResponder.ts` (`1857f5d`)
- Review: the author reviewed the feature with AI assistance before merging PRs #1 to #3 (2026-11-09); the co-authors (Kyrylo Kolomiiets, Artem Ankudinov, Andrii Moroz) took part in the review.
- Statuses and evidence were re-checked with an AI assistant (Claude Code) on 2026-11-28.
