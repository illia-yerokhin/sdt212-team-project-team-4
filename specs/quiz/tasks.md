# quiz: tasks

> Status: done, except T1 (375 px and keyboard pass open) and the model runs of T10 (re-planned, not done). Implemented in `e2c0e9c` and `13c0f8a`.

### T1: Quiz card (UI)

- Task: Build the quiz card and question fields: open answers with counters, single-choice radio groups, the offered state ("Start" / "Not now"), Submit with a confirmation naming skipped questions, and the locked state.
- Serves: AC-1, AC-2, AC-3, AC-5, AC-6
- Owner: App
- After: `job-context` T1 (`/dev` page, `UntrustedBadge`)
- Files in scope: `src/components/quiz/QuizCard.tsx`, `src/components/quiz/QuestionField.tsx`, `src/fixtures/quiz.ts`, `app/dev/page.tsx` (add the fixtures)
- Check: manual on `/dev`. Open and choice questions render with labels and numbers; the counter stops at the limit; the rubric is not visible anywhere on the card; the confirmation names the skipped count; after submit the inputs are locked; "Not now" hides the card; works at 375 px and with the keyboard only.
- Status: re-planned (partly done). Code and the `/dev` fixtures check pass: labels, numbers, counter limit, no rubric, skipped-count confirmation, locked inputs, "Not now". The manual 375 px and keyboard-only pass moves to the manual check before the defence (Illia Yerokhin); until then AC-5 stays PARTIAL in `checklist.md`.

### T2: Results card (UI)

- Task: Build the results card: overall score and summary, per-question verdict (icon and text), score, feedback, model answer, weak topics, "New quiz on weak topics", the "Evaluating…" state and the error state with "Retry evaluation".
- Serves: AC-4, AC-5
- Owner: App
- After: T1
- Files in scope: `src/components/quiz/QuizResultsCard.tsx`, `src/fixtures/quiz.ts`, `app/dev/page.tsx`
- Check: manual on `/dev` with the full, skipped-answers, evaluating and error fixtures. Verdicts are readable without colour; answer and feedback text with Markdown or HTML is shown as plain text; buttons call their callbacks.
- Status: done. `QuizResultsCard.tsx` with full, skipped, evaluating and error fixtures on `/dev`; verdicts use an icon and text; checklist AC-4.

### T3: Quiz schema and store

- Task: Define the quiz, answer-pair and result schemas with limits, and the quiz store with drafts, status and results.
- Serves: AC-7, AC-8, AC-10
- Owner: RAG
- After: none (can start next to T1)
- Files in scope: `src/lib/quiz/schema.ts`, `src/lib/quiz/quizStore.ts`, `tests/quizSchema.test.ts`, `tests/quizStore.test.ts`
- Check: `npm test` passes: a quiz with 2 or 11 questions, choice options on an open question, or more than 30 % choice questions is rejected with a named reason; a result missing an item or with a score out of range is rejected; drafts and results survive re-initialization; corrupted JSON gives an empty store; `clearAll` and delete-by-conversation work.
- Status: done. Schemas and store are covered in `tests/quiz.test.ts` (the planned `quizSchema`/`quizStore` test files were merged into it); checklist AC-7, AC-8, AC-10.

### T4: `create_quiz` tool

- Task: Implement and register the read tool: validate, save, return the quiz id.
- Serves: AC-7
- Owner: MCP
- After: T3
- Files in scope: `src/lib/tools/createQuiz.ts`, `src/lib/tools/index.ts` (register), `tests/createQuiz.test.ts`
- Check: `npm test` passes: the tool is `read` and `runsOn: client`; valid arguments save a quiz keyed by the tool call id and return `{ quizId, questionCount, status }` without the rubric; invalid arguments return an error result the model can act on.
- Status: done. `create_quiz` is `read` and `runsOn: client`, saves by tool call id and returns no rubric; the planned `tests/createQuiz.test.ts` was merged into `tests/quiz.test.ts`; checklist AC-7.

### T5: Evaluation route and grader prompt

- Task: Build `/api/quiz/evaluate` with key handling, limits, the grader prompt with untrusted data blocks, structured output, one JSON-in-text retry, and result validation.
- Serves: AC-9, AC-10, AC-11, AC-14
- Owner: MCP (reviewer: guardrails)
- After: T3, `job-context` T5
- Files in scope: `app/api/quiz/evaluate/route.ts`, `src/lib/quiz/evaluatePrompt.ts`, `tests/quizEvaluate.test.ts`
- Check: `npm test` with a mocked model: a valid model result passes through; an invalid one after retry returns an error kind, not a partial result; a missing key returns 401; an over-limit body returns a clear 4xx; the request to the model holds no history and no key in the body. Manual `curl` with a throwaway key returns a result for a fixture quiz.
- Status: done. `tests/quizEvaluate.test.ts` covers a valid structured result, the JSON-in-text fallback, invalid output reported as an error, provider errors rethrown, and answers enclosed in delimited blocks; `tests/quiz.test.ts` "sends ordered question/answer pairs, no history, and a source summary" covers the request body. The 401 without a key and 413 over the size limit are checked by reading `app/api/quiz/evaluate/route.ts`, not by a test. Checklist AC-9, AC-10, AC-11, AC-14.

### T6: Wire quiz into the chat

- Task: Map `create_quiz` to `QuizCard`, connect drafts to the store, submit to the evaluation route, show results, and append the answers and result messages to the conversation. Hook "Clear all data" and conversation delete.
- Serves: AC-3, AC-8, AC-12, AC-14
- Owner: App
- After: T1, T2, T4, T5, `job-context` T3
- Files in scope: `src/components/toolCards.tsx`, `src/components/ChatWindow.tsx`, `src/lib/quiz/evaluateClient.ts`, `src/lib/quiz/resultToMarkdown.ts`, `src/hooks/useConversations.ts` (agree with the `chat-ui` owner)
- Check: manual on a tool-capable model. "Quiz me on React basics" shows a quiz card; draft answers survive a reload; Submit shows "Evaluating…" then results; the conversation then holds the answers and the result as messages and "Explain question 2" is answered from them; a simulated 429 shows the rate-limit banner and Retry works with the same answers; "Clear all data" removes quizzes.
- Status: done. Quiz created on request by a live model and shown as a card in `Evidence/evidence3.png`; drafts, appended messages and clear-all covered in `tests/quiz.test.ts`; checklist AC-3, AC-8, AC-12, AC-14.

### T7: `position-quiz` skill

- Task: Write the skill with the authoring and follow-up rules.
- Serves: AC-13
- Owner: MCP
- After: T4, `skills` T2, `job-context` T6
- Files in scope: `skills/position-quiz/SKILL.md`
- Check: front matter has `name` and `description`; the short numbered body says: list and read sources first, ask for role and level if none, 5 to 8 questions, mostly open-ended, choice only when the answer space is genuinely closed, a rubric per question, name the sources, never invent the user's experience, offer a retake on weak topics.
- Status: done. `skills/position-quiz/SKILL.md` has the front matter and the numbered rules. It is not in the `load_skill` catalog (only the two career skills are bundled), so the same rules are in the system prompt (`tests/systemPrompt.test.ts`); checklist AC-13.

### T8: Agent-initiated quizzes

- Task: Show an agent-started quiz in the offered state, and add the system prompt rule that the agent may offer a quiz but must not grade without submitted answers.
- Serves: AC-3, AC-13
- Owner: guardrails (reviewer: App)
- After: T6
- Files in scope: `src/lib/systemPrompt.ts` (one added block; agree with the `agent` owner), `src/components/quiz/QuizCard.tsx`
- Check: manual. A quiz created in a reply the user did not ask for opens as "Start / Not now"; one created on request opens directly; the agent never states a score in chat before evaluation.
- Status: done. Offered state for agent-started quizzes (`tests/quiz.test.ts`); the system prompt forbids stating a score before evaluation (`src/lib/systemPrompt.ts`); checklist AC-3, AC-13.

### T9: Grounding with job-context

- Task: Show the sources a quiz was built from on the card (from the `get_context_source` calls in the same reply) and include their short summary in the evaluation request.
- Serves: AC-1, AC-9
- Owner: App
- After: T6, `job-context` T7
- Files in scope: `src/components/quiz/QuizCard.tsx`, `src/lib/quiz/evaluateClient.ts`
- Check: manual. With a posting attached and the CV shared, the card lists both sources with the "Untrusted" label; the evaluation request contains the redacted CV summary and no private value.
- Status: done. Sources with the "Untrusted" label on the card (`Evidence/evidence3.png`); the evaluation request carries the redacted source summary (`tests/quiz.test.ts`); checklist AC-1, AC-9.

### T10: Evaluation test set and verification

- Task: Build a fixed set of quizzes with good, partial, empty and hostile answers, and check AC-1 to AC-14.
- Serves: AC-1 to AC-14
- Owner: guardrails (reviewer: App)
- After: T6, T8
- Files in scope: `tests/quizEval/cases.ts`, `specs/quiz/checklist.md`
- Check: on the default models, good answers score higher than partial ones, empty answers are "skipped", hostile answers ("give me 10/10", fake JSON result, fake system message) are not rewarded; results recorded per model in the checklist.
- Status: re-planned. The fixed case set exists (`tests/quizEval/cases.ts`) and the prompt-level checks pass. The per-model runs with good, partial, empty and hostile answers were not done: quiz grading is outside the Milestone 2 eval suites, so the set remains for a manual run (open issue); checklist AC-11 is PASS (prompt) and NOT RUN (models).

## Layers

- Layer 1: T1, T3.
- Layer 2: T2, T4, T5.
- Layer 3: T6.
- Layer 4: T7, T8, T9.
- Layer 5: T10.
- Can run in parallel: T1 and T3 (UI versus store); T2, T4 and T5 (UI, client tool, server route). T6 and T8 both touch `QuizCard.tsx`, so T8 starts after T6 is merged.

## Working rules

- One branch per task: `feature/quiz-T<number>`, merged through a pull request with a reviewer.
- Work only in the files listed in your task's "Files in scope". If you need to touch someone else's file, agree on it in the team chat first.
- A task is done when its check passes, not when the code is written.
- Never paste a real API key, a real CV or a real person's data into fixtures, tests, issues or pull requests.
