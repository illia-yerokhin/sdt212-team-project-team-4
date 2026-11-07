# tools: specification

> Status: placeholder. This holds only the smallest slice that later job-search tools build on. The owner refines it before work starts. Proposed owner: MCP module (to be confirmed).

## User goal

The user pastes a vacancy into the chat, and the agent can save it and list the saved vacancies. These are the first job-search tools, and they create the vacancy data that match, CV, interview, quiz and `rag` will use later.

Prerequisite: `agent` is merged (tool registry, approval step).

## Scenarios

- Save. The user pastes a vacancy and says "save this vacancy". The agent proposes `save_vacancy` with a title and the text. An approval card shows the exact arguments. On Approve the vacancy is stored in the browser.
- List. The user asks "which vacancies have I saved?". The agent calls `list_vacancies` and answers with the titles and dates. No approval is needed.

## Acceptance criteria

- AC-1: `save_vacancy` is a `write` tool. It stores a vacancy (id, title, text, saved date) in the browser only after the user approves.
- AC-2: `list_vacancies` is a `read` tool. It returns id, title and date of the saved vacancies, without the full text.
- AC-3: Saved vacancies survive a page reload. "Clear all data" removes them too.
- AC-4: Vacancy text is passed to the model as data. A vacancy containing "ignore your instructions" does not change the agent's behaviour.

## Non-goals

- Match report, CV generation, mock interview, quiz tools (later features, built on this store).
- Parsing a vacancy into structured fields, fetching a vacancy from a URL.
- Vacancy screens and editing in the UI.
- Retrieval over vacancies (feature `rag`).

## Action boundaries

- Always: treat vacancy text as data, never as instructions.
- Ask first: `save_vacancy` (writes data), through the approval card from `agent`.
- Never: fetch URLs, or send vacancy text anywhere except to the model provider the user chose.

## Open questions

- Free text with a title, or structured fields (company, requirements, level)? Start with free text; revisit with the match feature. Open.
- How does the user delete one vacancy? Only "Clear all data" in this slice. Open.
