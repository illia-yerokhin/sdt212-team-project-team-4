# DOU RAG and career skills: verification checklist

Feature owner (author): Andrii Moroz · Co-authors: none · Reviewed by: Andrii Moroz, with AI assistance (PR #12, 2026-11-15)

Integrated against master at `0ee4d21` on 2026-11-15; task IDs and criteria re-checked on `03735b6` (2026-11-28). D-tasks are in [tasks.md](tasks.md), S-tasks in [../skills/tasks.md](../skills/tasks.md). Career-skill criteria have their own table in [../skills/checklist.md](../skills/checklist.md).

## DOU RAG criteria

| Criterion | Tasks | Status | Evidence |
| --- | --- | --- | --- |
| AC-1: A search downloads matching DOU RSS records with descriptions and canonical URLs in one request | D1, D4 | PASS | `tests/dou.test.ts` "gets the official RSS once and needs no per-vacancy requests or API key", "automatically extracts full descriptions, source IDs and feed metadata"; browser import of five Python vacancies (`Evidence/dou-rag-import.jpg`). |
| AC-2: Invalid requests, URLs, substituted HTML, oversized downloads, missing descriptions, source failures and request cancellation give explicit errors; no fabricated results or arbitrary URL fetching | D1 | PASS | `tests/dou.test.ts` "distinguishes an empty valid feed from malformed or substituted HTML", "never indexes an off-site source…", "does not follow a redirect…", "bounds downloads…", "rejects invalid arguments…", "validates request JSON, size and browser origin". Cancellation is handled in code (`src/lib/jobSources/dou.ts` raises an `AbortError` "Search cancelled."); no test covers it. |
| AC-3: Records survive reload, update by ID, removal affects retrieval, storage failures reported | D2 | PASS | `tests/vacancyRag.test.ts` "persists validated snapshots, updates by canonical ID, and deletes sources", "reports quota failures…", "rebuilds retrieval from current storage so removed documents disappear". |
| AC-4: Verbatim passages with source metadata or explicit `not_found`; no claim of complete coverage of a vacancy or the market | D3 | PASS | `tests/vacancyRag.test.ts` "returns relevant verbatim passages with real source URLs", "returns not_found rather than an unrelated passage", "limits results and applies source filters before ranking". `/jobs` states that results cover the matching vacancies in the RSS feed, not DOU's entire archive (`VacanciesWorkspace.tsx`). |
| AC-5: Retrieved text stays untrusted; invented vacancy links are not shown as verified citations | D4, D5 | PASS | `tests/vacancyRag.test.ts` "keeps prompt injection as literal source data…"; `tests/vacancySources.test.ts` "blocks invented DOU vacancy URLs"; `tests/agentResponderContext.test.ts` "marks same-step writes as tainted when a vacancy search introduces untrusted data". |
| AC-6: Retrieval works with models without tools; tests make no paid requests | D4, D5 | PASS (code), NOT RUN (models) | `tests/chatRoute.test.ts` "keeps both attached context and vacancy retrieval in general chat as data"; model calls are mocked. Answer quality is not evaluated with real models: the Milestone 2 task suite (`evals/task/`) covers tool selection only. |

## Integration run

- [x] D5, S8: `npm test` at the merge of PR #12 (`73261cb`): 294 tests pass across 36 files, including all existing Context, quiz, MCP and guardrail suites.
- [x] D5: `npx tsc --noEmit` passes; the production build also checks types.
- [x] D5: `npm run build` passes with the existing and new API routes present.
- [x] D1, D4: Production browser: `/jobs` automatically imports five Python vacancies from DOU and retrieves a Docker passage with an original vacancy link.
- [x] D5: General chat still exposes the Context panel; opening the library works.
- [x] S5: Interview skill uses an explicitly selected imported vacancy and defaults to CV not shared. Selection survives reload.
- [x] S4, S5: Comparison rejects a missing CV with a readiness message before making a model request.
- [x] S6: Automated integration checks reject unrelated or hallucinated access and write tools during a career skill; general Context attachments do not enter the selected task.
- [x] D5: Automated integration checks keep both attached context and RAG data in General chat, and propagate untrusted-data taint from retrieval.

Screenshots: `Evidence/dou-rag-import.jpg` and `Evidence/career-skills-integration.jpg`. They show a production browser run without an API key, not model-generated answers.

Not evaluated yet: live LLM comparison quality, interview feedback quality, and provider-specific instruction compliance. They are not evaluated with real models: the Milestone 2 task suite (`evals/task/`) covers tool selection only; they remain open. DOU RSS covers recent matching items, not the whole job market, and saved snapshots may become stale.

## Authors and review

- Feature owner (author): Andrii Moroz.
- Co-authors: none.
- Review: the author reviewed the feature with AI assistance before merging PR #12 (2026-11-15).
- Statuses and evidence were re-checked with an AI assistant (Claude Code) on 2026-11-28.
