# Career skills: implementation tasks

> Status: all tasks done (Andrii Moroz, `1857f5d`, PR #12). Results per acceptance criterion are in [checklist.md](checklist.md); the browser integration run is in [DOU RAG and career skills checklist](../dou-rag/checklist.md).

Acceptance criteria are numbered 1 to 10 in [spec.md](spec.md) and are referred to here as AC-1 to AC-10.

### S1: Two bundled career skills

- Task: Write two bounded English `SKILL.md` files with explicit comparison and interview behaviour.
- Serves: AC-1, AC-5, AC-6
- Owner: Andrii Moroz (RAG)
- Files in scope: `skills/cv-vacancy-match/SKILL.md`, `skills/interview-preparation/SKILL.md`
- Check: front matter has only `name` and `description`; the comparison skill forbids match percentages, invented experience and guaranteed outcomes; the interview skill requires one question at a time, feedback, STAR coaching and a finish summary.
- Status: done. `tests/skills.test.ts` "bundles the current SKILL.md files exactly"; both files read on 2026-11-28 and contain the required rules.

### S2: Static catalog and `load_skill`

- Task: Build and validate a static catalog at build time; expose metadata to the prompt and a server-owned `load_skill` read tool.
- Serves: AC-2, AC-3
- Owner: Andrii Moroz (RAG)
- Files in scope: `scripts/build-skills.mjs`, `src/lib/skills/bundled.ts`, `src/lib/skills/catalog.ts`, `src/lib/skills/loadSkill.ts`
- Check: `npm test`: the prompt lists names and descriptions only; only bundled names load; malformed metadata, duplicate fields and mismatched folders are rejected; browser tools cannot shadow `load_skill`.
- Status: done. `tests/skills.test.ts` (5 tests) and `tests/chatRoute.test.ts` "keeps load_skill server-owned and validates names against the bundle" pass.

### S3: Professional CV evidence

- Task: Prepare professional CV evidence with privacy filtering, stable reference IDs and explicit limits.
- Serves: AC-5, AC-7, AC-10
- Owner: Andrii Moroz (RAG)
- Files in scope: `src/lib/skills/profileContext.ts`
- Check: `npm test`: contacts, private fields and private sections are omitted, including repeated values; a contacts-only profile counts as missing evidence; oversized or malformed input is rejected, not truncated.
- Status: done. `tests/careerContext.test.ts` "professional CV boundary" (4 tests) passes.

### S4: Selected vacancy and task validation

- Task: Validate the selected vacancy and task on the client and the server; keep vacancy and CV text outside the system instructions.
- Serves: AC-5, AC-8, AC-10
- Owner: Andrii Moroz (RAG)
- Files in scope: `src/lib/skills/context.ts`, `src/lib/skills/clientContext.ts`, `app/api/chat/route.ts`
- Check: `npm test`: a comparison needs an existing vacancy and readable CV evidence; injected instruction fields and unknown skill names are rejected; the snapshot is sent as data.
- Status: done. `tests/careerContext.test.ts` "requires an explicit existing vacancy…", "rejects arbitrary instructions…"; `tests/chatRoute.test.ts` "rejects unknown skill names…", "activates the bundled CV skill for models without tools and sends the complete selected snapshot as data".

### S5: Chat controls

- Task: Add the skill and vacancy selectors, readiness feedback, the input preview and start/restart actions; persist choices per conversation.
- Serves: AC-4, AC-6, AC-7
- Owner: Andrii Moroz (RAG)
- Files in scope: `src/components/CareerSkillControls.tsx`, `src/components/ChatWindow.tsx`
- Check: in the browser: selection survives reload; comparison without a CV shows a readiness message before any model request; interview defaults to CV not shared; the preview shows exactly what will be sent.
- Status: done. Browser run recorded in `../dou-rag/checklist.md` and `Evidence/career-skills-integration.jpg`.

### S6: Tool scope and context isolation

- Task: Expose only the needed tools during a skill, and separate conversation context across modes, vacancies and input revisions.
- Serves: AC-8, AC-9
- Owner: Andrii Moroz (RAG)
- Files in scope: `src/lib/agentResponder.ts`, `app/api/chat/route.ts`, `src/lib/skills/context.ts`
- Check: `npm test`: unrelated MCP and write tools are absent in a skill session; hallucinated access or write calls are refused; Context-panel attachments do not enter a selected task; a changed context does not resend older skill messages.
- Status: done. `tests/agentResponderContext.test.ts` "isolates career tasks from Context attachments and refuses hallucinated access/write tools"; `tests/agentResponder.test.ts` "sends a complete selected career context…" and "continues the same interview…"; `tests/careerContext.test.ts` "separates sessions…"; `tests/chatRoute.test.ts` "activates interview practice without a CV and skips unrelated MCP discovery", "does not mix general Context-panel attachments…".

### S7: Tables and labels

- Task: Render requirement tables and keep visible skill and source labels on answers.
- Serves: AC-4
- Owner: Andrii Moroz (RAG)
- Files in scope: `src/components/MessageBubble.tsx`
- Check: `npm test`: a comparison renders as a GFM table with the active skill label; invented vacancy links are not rendered as verified citations.
- Status: done. `tests/vacancySources.test.ts` (3 tests) and `tests/markdownTables.test.ts` pass.

### S8: Test coverage

- Task: Add privacy, prompt construction, input validation, history and rendering tests.
- Serves: AC-1 to AC-10
- Owner: Andrii Moroz (RAG)
- Files in scope: `tests/skills.test.ts`, `tests/careerContext.test.ts`, `tests/careerFixture.ts`, career cases in `tests/agentResponder.test.ts`, `tests/agentResponderContext.test.ts`, `tests/chatRoute.test.ts`, `tests/vacancySources.test.ts`
- Check: `npm test` is green and makes no paid provider request.
- Status: done. `npm test`: 36 files, 294 tests pass on `03735b6`; model requests are mocked.

### S9: Documentation

- Task: Document usage, authoring, limits, data flow and what live-model verification does not cover.
- Serves: AC-10
- Owner: Andrii Moroz (RAG)
- Files in scope: `README.md`, `specs/skills/`
- Check: README explains how to use and author a skill, the 12,000-character vacancy and 150-field / 10,000-character CV limits, and that model quality needs the user's key.
- Status: done. README section "Career Skills: CV Comparison and Interview Preparation".

## Working rules

- A task is done when its check passes, not when the code is written.
- Never paste a real API key, a real CV or a real person's data into fixtures, tests, issues or pull requests.
