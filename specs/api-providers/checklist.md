# Verification

Prepared on 2026-11-30 against master at 2a52d0f.

- [x] `npm test`: 355 tests pass in 44 files, including existing RAG, career skills, Context, quiz, MCP and guardrail suites.
- [x] Production build and its TypeScript checks pass.
- [x] Provider config tests cover URL normalization, rejected URLs, legacy credential migration, endpoint binding, persistence and explicit tool capability.
- [x] Transport tests cover private/special IPv4/IPv6, mixed DNS answers, address pinning, redirect prohibition, cancellation and connection cleanup.
- [x] Real installed SDK code parses simulated compatible SSE text and tool-call responses with the selected model and credential.
- [x] Chat, quiz and key-check route tests verify destination selection and retention of OpenRouter defaults.
- [x] Production browser shows invalid URL feedback, applies and normalizes a manual endpoint/model, and retains them after reload. A deliberately invalid fixture key produces a provider-specific rejection and is not saved. This check generated no completion.

Screenshot: Evidence/custom-api-settings.jpg. The displayed OpenAI URL and model are a configuration example, with no connected key. No user-supplied credential was used, saved into the repository or tested. Generation with a real custom-provider account and its model permissions remains unverified.
