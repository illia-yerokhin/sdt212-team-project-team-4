# rag: tasks

> Status: re-planned. Implemented by Andrii Moroz as [DOU search and local RAG](../dou-rag/spec.md) (tasks D1 to D5), which replaces this saved-vacancy-only proposal. No work is tracked here.

### T1: Chunker

- Task: Split a source (id, title, text) into chunks that keep the source id and position.
- Serves: AC-1
- Owner: RAG
- After: none
- Files in scope: `src/lib/rag/chunk.ts`, `tests/chunk.test.ts`
- Check: `npm test` passes: chunks cover the whole text, none is empty, and each keeps the source id and title.
- Status: re-planned → `dou-rag` D3 (done): BM25 over overlapping windows in `src/lib/rag/search.ts` replaces a separate chunker.

### T2: Keyword search

- Task: Score chunks for a query and return the top `K`, or a "nothing found" result.
- Serves: AC-1, AC-2
- Owner: RAG
- After: T1
- Files in scope: `src/lib/rag/search.ts`, `tests/search.test.ts`
- Check: `npm test` passes: a query with a word from a chunk returns that chunk first; a query with no matching word returns "nothing found"; at most `K` results.
- Status: re-planned → `dou-rag` D3 (done): top passages with source metadata, or an explicit `not_found` (`tests/vacancyRag.test.ts`).

### T3: `search_materials` tool

- Task: Implement and register the read tool over the vacancy store.
- Serves: AC-1, AC-2, AC-3, AC-4
- Owner: RAG
- After: T2, `tools` T1
- Files in scope: `src/lib/tools/searchMaterials.ts`
- Check: the tool is marked `read`; with two saved vacancies a question about one returns fragments with that source's title; the browser's network tab shows no request during the search.
- Status: re-planned → `dou-rag` D4 (done): the read tool is `search_vacancy_materials`; General chat also attaches retrieved passages automatically.

### T4: Test questions and verification

- Task: Write five test questions with expected sources, and check AC-1 to AC-4.
- Serves: AC-1 to AC-4
- Owner: guardrails (reviewer: RAG)
- After: T3
- Files in scope: `specs/rag/checklist.md`
- Check: for each question the expected source is returned or "nothing found" is returned as expected; the agent's answers name sources and do not invent content; results recorded.
- Status: re-planned → `dou-rag` D3 (retrieval tests, done). Model-answer quality is not evaluated with real models: the Milestone 2 task suite (`evals/task/`) covers tool selection only.

## Layers

- Layer 1: T1.
- Layer 2: T2.
- Layer 3: T3.
- Layer 4: T4.
- Can run in parallel: none; each task needs the one before it.

## Working rules

- One branch per task: `feature/rag-T<number>`, merged through a pull request with a reviewer.
- Work only in the files listed in your task's "Files in scope". If you need to touch someone else's file, agree on it in the team chat first.
- A task is done when its check passes, not when the code is written.
- Never paste a real API key into the repository, issues, pull requests or chat screenshots.
