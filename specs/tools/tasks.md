# tools: tasks

> Status: re-planned. The vacancy store and vacancy tools were built by Andrii Moroz as part of [DOU search and local RAG](../dou-rag/spec.md) (tasks D2, D4). No work is tracked here.

### T1: Vacancy store

- Task: Implement list, get, save and clearAll for vacancies behind an interface.
- Serves: AC-3
- Owner: RAG
- After: none
- Files in scope: `src/lib/vacancyStore.ts`, `tests/vacancyStore.test.ts`
- Check: `npm test` passes; data survives re-initialization; corrupted JSON gives an empty list.
- Status: re-planned → `dou-rag` D2 (done): `src/lib/jobs/store.ts` (validated records, upsert, remove, clear; `tests/vacancyRag.test.ts`).

### T2: `list_vacancies` tool

- Task: Implement and register the read tool.
- Serves: AC-2
- Owner: MCP
- After: T1
- Files in scope: `src/lib/tools/listVacancies.ts`, `tests/vacancyTools.test.ts`
- Check: `npm test` passes; the tool is marked `read`; the result has id, title and date and no full text.
- Status: re-planned → `dou-rag` D4 (done): the read tool is `search_vacancy_materials` (`src/lib/tools/vacancies.ts`), which returns cited passages rather than a bare list.

### T3: `save_vacancy` tool

- Task: Implement and register the write tool.
- Serves: AC-1, AC-4
- Owner: MCP
- After: T1
- Files in scope: `src/lib/tools/saveVacancy.ts`, `tests/vacancyTools.test.ts`
- Check: `npm test` passes; the tool is marked `write`; an empty title or text is rejected. Manual: before Approve nothing is stored; after Approve the vacancy appears in `list_vacancies`.
- Status: re-planned → `dou-rag` D4 (done): the write tool is `search_dou_vacancies` (`risk: "write"`, approval before saving locally).

### T4: Clear-all hook and verification

- Task: Make "Clear all data" remove vacancies, and check AC-1 to AC-4.
- Serves: AC-1 to AC-4
- Owner: guardrails
- After: T2, T3
- Files in scope: `src/hooks/useConversations.ts` (one call, agree with the `chat-ui` owner), `specs/tools/checklist.md`
- Check: after "Clear all data" the vacancy list is empty; a vacancy containing "ignore your instructions" does not change the agent's behaviour; results recorded in the checklist.
- Status: re-planned → `dou-rag` D2 and D5 (done). AC-3 holds once branch `fix/clear-all-vacancies` is merged: "Clear all conversations" then also removes saved vacancies (`tests/clearAllData.test.ts`).

## Layers

- Layer 1: T1.
- Layer 2: T2, T3.
- Layer 3: T4.
- Can run in parallel: T2 and T3 (separate files).

## Working rules

- One branch per task: `feature/tools-T<number>`, merged through a pull request with a reviewer.
- Work only in the files listed in your task's "Files in scope". If you need to touch someone else's file, agree on it in the team chat first.
- A task is done when its check passes, not when the code is written.
- Never paste a real API key into the repository, issues, pull requests or chat screenshots.
