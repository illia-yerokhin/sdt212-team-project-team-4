# DOU RAG and career skills: integration verification

Integrated against master at 0ee4d21 on 2026-11-15. Owner: Andrii Moroz.

- [x] `npm test`: 294 tests pass across 36 files, including all existing Context, quiz, MCP and guardrail suites.
- [x] `npx tsc --noEmit`: passes; production build also checks types.
- [x] `npm run build`: passes with the existing and new API routes present.
- [x] Production browser: `/jobs` automatically imports five Python vacancies from DOU and retrieves a Docker passage with an original vacancy link.
- [x] General chat still exposes the Context panel; opening the library works.
- [x] Interview skill uses an explicitly selected imported vacancy and defaults to CV not shared. Selection survives reload.
- [x] Comparison rejects a missing CV with a readiness message before making a model request.
- [x] Automated integration checks reject unrelated/hallucinated access and write tools during a career skill; general Context attachments do not enter the selected task.
- [x] Automated integration checks retain both attached context and RAG data in General chat, and propagate untrusted-data taint from retrieval.

Screenshots: Evidence/dou-rag-import.jpg and Evidence/career-skills-integration.jpg. These show a production browser run without an API key, not model-generated answers.

Not evaluated: live LLM comparison quality, interview feedback quality, or provider-specific instruction compliance. Those require the user's OpenRouter key and selected model. DOU RSS covers recent matching items, not the complete job market, and saved snapshots may become stale.
