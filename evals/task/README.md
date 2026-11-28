# Task suite

**What it checks.** The agent's main task: helping a job seeker with their own materials by choosing the right app tool and calling it with fitting arguments, or by not acting when the request should not lead to an action. The tools are:

- quiz: `create_quiz`
- saved materials: `list_context_sources`, `request_source_access`
- CV access: `request_cv_access`
- conversation title: `rename_conversation`
- MCP interview topics: `list_interview_topics`
- DOU search: `search_dou_vacancies`
- date: `get_current_datetime`

- Cases: [`cases.ts`](cases.ts), 13 cases, 10 act and 3 decline. Each has its input, the expected act/decline, a pass criterion written before any run (commit `e5f3631`), and the source it came from: a checklist row, an earlier manual run such as `Evidence/evidence3.png`, or a spec scenario.
- Grader: [`grader.ts`](grader.ts). It reads the recorded tool calls and arguments, the approval decisions and the final stored state (saved quizzes, conversation title), never the reply text. No model judge is used.
- Trials: 3 per case, recorded in `runs/baseline/` and `runs/candidate/`. Each trace stores the model identifier and settings.
- Approval policy in the runs: write tools the user asked for are approved; the DOU search is denied, so nothing is downloaded.

## Command

```bash
npm run eval:task -- baseline    # qwen2.5:3b
npm run eval:task -- candidate   # qwen2.5:7b
npm run eval:task -- grade       # re-scores runs/ with no model call -> results.md, results.json
```

## Controlled comparison

The single change is the model: `qwen2.5:3b` (baseline) against `qwen2.5:7b` (candidate). Everything else is held fixed:

- the cases;
- the app code at commit `e5f3631` (prompt, tools, guardrails);
- Ollama 0.40.16 with an 8192-token context and default sampling;
- the approval policy.

## Results

Full per-trial table: [`results.md`](results.md).

| Variant | Model | Passed | Pass rate | 95 % interval (Wilson) |
| --- | --- | --- | --- | --- |
| baseline | qwen2.5:3b | 20 / 39 | 51.3 % | 36.2 % – 66.1 % |
| candidate | qwen2.5:7b | 22 / 39 | 56.4 % | 41.0 % – 70.7 % |

**Claim.** The 7B model scored 5 points higher, but the intervals overlap almost completely. These 39 trials per variant do **not** show that the larger model is better at this task.

The intervals treat the 39 trials as independent. They are really 13 cases × 3 trials, so the true uncertainty is wider still.

The two models fail differently:

| Case | baseline (3b) | candidate (7b) |
| --- | --- | --- |
| T02 quiz on a topic | 0 / 3 | 3 / 3 |
| T13 decline: "don't rename" | 0 / 3: renames anyway | 3 / 3 |
| T07 MCP interview topics | 3 / 3 | 0 / 3: answers from its own knowledge |
| T01 quiz from the attached posting | 2 / 3 | 1 / 3 |

Both models fail every trial of T04, T05, T06 and T10:

- **T04, T05, T10:** they do not look up saved materials that are not attached, and answer from the attached data block or say nothing is saved.
- **T06:** they ask the user to paste the CV instead of requesting access to it with `request_cv_access`.

## One failure traced

**Trial:** `runs/baseline/T01-quiz-from-posting-t1.json` (qwen2.5:3b), "Make me a short practice quiz for this position" with the React posting attached.

1. **Step 1, the first failing step.** The model calls `create_quiz` with `title`, `role` and `sourceIds` but **without the required `questions` array**. The tool registry validates the arguments and returns the error `Invalid arguments for tool "create_quiz": questions — Required`. No quiz is saved.
2. **Step 2.** The error goes back to the model as a tool result. The model explains the problem in text ("the tool requires an array of questions…") and then writes a quiz as plain text instead of calling the tool again. No quiz was saved.

**Cause:** the small model drops a required nested argument from a large tool schema. Argument validation stopped a malformed call, as designed, but nothing makes the model retry.

**What would help:** a shorter `create_quiz` schema, an example in the tool description, or one automatic retry with the validation message.
