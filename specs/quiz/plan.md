# quiz: technical plan

> Status: implemented as planned.

## Choices

- UI first. The quiz card and the results card are built against fixtures (a quiz, a draft, a full result, an error) before the tool, the store and the evaluation exist.
- The quiz lives in the chat as the `create_quiz` tool call. Its `toolCallId` is the quiz id. `MessageBubble` renders `QuizCard` for it through the `toolCards` map from `job-context` T3 instead of the generic card, so `Message` and `Conversation` in `types.ts` need no new fields, and the rubric in the arguments is never dumped as JSON.
- `create_quiz` is a `read`, `runsOn: client` tool. It validates the arguments, saves the quiz to the quiz store, and returns `{ quizId, questionCount, status: "shown_to_user" }` to the model, so the model ends its reply with "fill in the quiz above". The loop does not pause waiting for answers; filling in can take a day.
- Quiz store in localStorage, separate from conversations, behind the same small interface as `storage.ts`. It holds the quiz (with rubric), the draft answers (saved on each change, debounced), the status (`offered`, `open`, `submitted`, `evaluated`, `failed`, `dismissed`) and the result.
- Submission format: an ordered list of `{ question, answer }` pairs (a list, not an object keyed by question text, so duplicate or long questions are safe), plus question ids and rubric for the evaluator.
- Evaluation in a dedicated route `/api/quiz/evaluate`. It reads the key from the header like `/api/chat`, checks size limits, and calls the model with `generateObject` and a zod result schema (AI SDK v4). If structured output fails, it retries once with a JSON-in-text prompt and validates it. The route reuses `provider.ts`, `errors.ts` and `agentLimits.ts` and stays stateless.
- The evaluation prompt is separate from the career-assistant prompt: a strict grader that scores against the rubric, with questions, answers and source summaries in untrusted data blocks built by `wrapUntrusted` from `job-context` T5.
- After a valid result, `ChatWindow` appends a user message (the answers, compact) and an assistant message (the result as Markdown) to the conversation, so later turns see the result through the normal history.
- The skill `position-quiz` holds the authoring rules (gather context, 5 to 8 questions, mostly open-ended, grounded, rubric per question). Tool argument validation enforces the hard limits, so a model that skips the skill still cannot create a bad quiz.
- MCP reference (`feature/mcp-T3`): `create_quiz` uses a zod input schema and short description in the same shape as MCP tools, so it can be served by the MCP server later if the team decides to. Evaluation needs an LLM call and stays in the app (MCP sampling is a non-goal of `mcp`).

## Components and files

```
app/
  api/quiz/evaluate/route.ts         # POST: key, limits, structured evaluation (T5)
  dev/page.tsx                       # edit: add quiz fixtures to the preview (T1, T2)
src/
  components/quiz/
    QuizCard.tsx                     # questions, answers, counters, submit/confirm, offered state (T1)
    QuestionField.tsx                # open text field or radio group (T1)
    QuizResultsCard.tsx              # score, per-question verdicts, weak topics, retry (T2)
  components/toolCards.tsx           # edit: map create_quiz -> QuizCard (T6)
  components/ChatWindow.tsx          # edit: submit handler, append result messages (T6)
  lib/quiz/
    schema.ts                        # Quiz, Question, Answer pair, Result zod schemas and limits (T3)
    quizStore.ts                     # quizzes, drafts, status, results (T3)
    evaluatePrompt.ts                # grader prompt builder using wrapUntrusted (T5)
    evaluateClient.ts                # browser call to /api/quiz/evaluate with error mapping (T6)
    resultToMarkdown.ts              # result -> assistant message text (T6)
  lib/tools/
    createQuiz.ts                    # read tool (T4)
  fixtures/quiz.ts                   # fixture quiz, draft, result, error (T1)
skills/
  position-quiz/SKILL.md             # authoring rules (T7; needs skills loader)
tests/
  quizSchema.test.ts
  quizStore.test.ts
  createQuiz.test.ts
  quizEvaluate.test.ts
```

## Data flow

```mermaid
sequenceDiagram
  participant U as User
  participant C as Chat (agentResponder)
  participant T as Tools (browser)
  participant Q as quizStore
  participant R as /api/chat
  participant E as /api/quiz/evaluate
  participant L as Provider
  U->>C: "Quiz me for this role"
  C->>R: message
  R->>L: request
  L-->>C: list_context_sources / get_context_source
  C->>T: read sources (job-context)
  L-->>C: create_quiz(questions, rubric)
  C->>T: validate
  T->>Q: save quiz
  T-->>C: { quizId, status: shown_to_user }
  C-->>U: QuizCard + "fill in the quiz above"
  U->>Q: answers (draft, autosaved)
  U->>E: Submit: [{question, answer}] + rubric (key in header)
  E->>L: grader prompt, structured output
  L-->>E: result
  E-->>U: validated result
  U->>Q: save result
  U->>C: append answers + result messages to conversation
```

## Agent task and tools

- Agent task: build a fair, grounded quiz for a position from the user's material, then help the user improve after the evaluation.
- Tools:
  - `create_quiz` (read, client): validates and shows a quiz in the chat.
  - From `job-context`: `list_context_sources`, `get_context_source` to gather the posting and the redacted CV.
- Skill: `position-quiz` (authoring rules and follow-up behaviour).
- Evaluation is not a tool the model calls: it is a separate request the UI makes on Submit, so the model in the chat cannot grade without the user's answers.

## Existing constraints

- Depends on `job-context` T3 (`toolCards` map) and T5 (`wrapUntrusted`); without T6 of `job-context`, quizzes are built only from the conversation.
- `agentResponder` keeps only the last tool call of a step; a model that calls the read tools and `create_quiz` in one step loses calls until `job-context` T7 fixes it.
- The history sent to the model contains only message text, not tool calls, which is why results are appended as normal messages (AC-12).
- `MAX_BODY_BYTES` (100 KB) caps the evaluation request; 10 answers of 2 000 characters plus rubric and summaries fit.
- Free models may produce poor or invalid structured output; the result schema and retry handle invalid output, but grading quality varies by model.

## Risks and re-planning

- Open risk: the model writes questions that the rubric does not support, or grades inconsistently. Mitigated by a rubric per question and a strict grader prompt; measured on a fixed set in T10.
- Open risk: free models fail `generateObject`. Fallback to JSON-in-text with validation; if both fail, the error state with retry. Mark models that pass in the model list.
- Open risk: long quizzes push the chat history over `MAX_HISTORY_MESSAGES`, so early quiz context drops out. Results are summarised compactly.
- Assumption that would require re-planning: one quiz per tool call, finished in its conversation. A cross-conversation quiz history or spaced repetition needs a quiz screen and a different store shape.
