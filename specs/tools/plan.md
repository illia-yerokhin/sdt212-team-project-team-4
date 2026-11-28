# tools: technical plan

> Status: re-planned. Superseded by [DOU search and local RAG](../dou-rag/plan.md).

## Choices

- Vacancy store: localStorage behind a small interface (list, get, save, clearAll), kept apart from conversations. It follows the `chat-ui` storage pattern, so a move to IndexedDB stays local.
- Tools are registered in the `agent` tool registry. Both run in the browser (`runsOn: client`), because the data lives in the browser.
- `save_vacancy` is `write` (approval). `list_vacancies` is `read`.

## Components and files

```
src/lib/
  vacancyStore.ts          # list/get/save/clearAll for vacancies
  tools/saveVacancy.ts     # write tool
  tools/listVacancies.ts   # read tool
tests/
  vacancyStore.test.ts
  vacancyTools.test.ts
```

## Data flow

The user pastes a vacancy. The model calls `save_vacancy`. The `agent` loop shows the approval card; on Approve `saveVacancy` writes to `vacancyStore`. `list_vacancies` reads from the same store. `clearAll` from `chat-ui` also calls the vacancy store's `clearAll`.

## Agent task and tools

- Agent task: keep the user's saved vacancies and report them.
- Tools: `save_vacancy` (write): stores a vacancy. `list_vacancies` (read): lists saved vacancies.

## Existing constraints

- Needs the registry, the approval step and the storage layer from `agent` and `chat-ui`.
- localStorage size limit; vacancies are long texts.

## Risks and re-planning

- Open risk: a vacancy is long and may exceed the model's context together with the history. Revisit with `rag`.
- Assumption that would require re-planning: free text is enough. If match needs structured fields, `vacancyStore` gets a new shape.
