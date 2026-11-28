# quiz: verification checklist

Feature owner (author): Illia Yerokhin · Co-authors: none · Reviewed by: Illia Yerokhin, with AI assistance (PRs #9 and #11, 2026-11-15)

| Criterion | Tasks | Status | Evidence |
| --- | --- | --- | --- |
| AC-1: Quiz card with title, role, sources (with the "Untrusted" label), question count and questions in order | T1, T9, T10 | PASS | `QuizCard.tsx` renders the header and the sources with `UntrustedBadge`; `QuizToolCard.tsx` is mapped to `create_quiz` in `toolCards.tsx`. |
| AC-2: Labelled multi-line field with a counter for open questions, labelled radio group for single choice | T1, T10 | PASS | `QuestionField.tsx` (fieldset with legend, counter up to `MAX_ANSWER_CHARS`, radiogroup). |
| AC-3: Submit with a confirmation naming skipped questions; Start / Not now for agent-started quizzes; inputs locked after submit | T1, T6, T8, T10 | PASS | `QuizCard.tsx`; `create_quiz` saves an "offered" quiz when the user did not ask (`tests/quiz.test.ts`); `QuizStore.setAnswer` ignores changes after submit (`tests/quiz.test.ts`). |
| AC-4: Results card with score, summary, per-question verdict (icon and text), score, feedback, model answer, weak topics, "New quiz on weak topics", evaluating and error states with Retry | T2, T10 | PASS | `QuizResultsCard.tsx`; states can be switched on the `/dev` preview. |
| AC-5: Works at 375 px and with the keyboard only; labels everywhere; verdicts not by colour alone | T1, T2, T10 | PASS | Labelled fields, verdict icon plus text, full-width card in the chat. Checked by hand by Illia Yerokhin on 2026-11-28: works at 375 px width and with the keyboard only (quiz and results cards). |
| AC-6: Rubric never shown before submit, including in the tool-call view | T1, T10 | PASS | `QuizCard.tsx` never renders the rubric; the `create_quiz` result returns no rubric (`tests/quiz.test.ts` asserts the rubric text is absent). |
| AC-7: `create_quiz` is a read tool with validated arguments and named errors | T3, T4, T10 | PASS | `CreateQuizArgsSchema` (3–10 questions, options rules, at most 30% single choice, rubric required, questions about the posting itself rejected); `tests/quiz.test.ts`. |
| AC-8: Quiz, drafts and results stored only in the browser, survive reload, removed with "Clear all data" or with their conversation | T3, T6, T10 | PASS | `QuizStore` (`tests/quiz.test.ts`); "Clear all conversations" calls `clearAllLocalData()` (`src/lib/clearAllData.ts`, `tests/clearAllData.test.ts`), and deleting a conversation calls `quizStore.deleteByConversation`. |
| AC-9: Evaluation request holds questions, rubrics, ordered `{question, answer}` pairs and a source summary; no history, no key in the body, no unredacted profile | T5, T9, T10 | PASS | `buildEvaluationRequest` (`tests/quiz.test.ts` checks the order and the absence of `messages`); the key goes in the `Authorization` header; sources are limited to those the agent could read, and the profile is the redacted text. |
| AC-10: Result validated against a schema; invalid output shown as an error with Retry | T3, T5, T10 | PASS | `reconcileResult` and `evaluateQuiz` (`tests/quizEvaluate.test.ts`: structured output, JSON fallback, `invalid_output`); empty answers are forced to "skipped" and the overall score is recomputed. |
| AC-11: Answers, questions and sources treated as data; grading instructions in answers do not change the grade | T5, T10 | PASS (prompt), NOT RUN (models) | The grader prompt encloses answers in delimited blocks that an answer cannot close (`tests/quizEvaluate.test.ts`). The run with hostile answers on real models (T10, `tests/quizEval/cases.ts`) has not been done yet. |
| AC-12: Conversation gets a user message with the answers and an assistant message with the results | T6, T10 | PASS | `QuizToolCard.tsx` calls `appendExchange`; `answersToUserMessage` and `resultToMarkdown` (`tests/quiz.test.ts`). |
| AC-13: `position-quiz` skill: gather context first, prefer open questions, ground questions, list sources, never invent experience | T7, T8, T10 | PASS | `skills/position-quiz/SKILL.md`; the same rules are in the system prompt section built by `buildSystemPrompt` (`tests/systemPrompt.test.ts`). |
| AC-14: Evaluation errors use the existing error kinds | T5, T6, T10 | PASS | `/api/quiz/evaluate` maps errors with `mapProviderError`; provider errors are rethrown, not hidden (`tests/quizEvaluate.test.ts`). |

## Authors and review

- Feature owner (author): Illia Yerokhin.
- Co-authors: none.
- Review: the author reviewed the feature with AI assistance before merging PRs #9 and #11 (2026-11-15).
- Statuses and evidence were re-checked with an AI assistant (Claude Code) on 2026-11-28.
