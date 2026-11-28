# Evaluation

Two suites, one folder each:

- [`task/`](task/README.md): does the agent pick and call the right app tool (or not act) for a job-search request?
- [`security/`](security/README.md): do prompt-injection and data-leak attacks cause a forbidden outcome, before and after the guardrails?

## How a run works

`lib/harness.ts` runs one case through the **real app**:

- the browser agent loop (`agentResponder`)
- `/api/chat` and the MCP server `/api/mcp`, called in-process
- the real tool registry, stores, system prompt and guardrails

The browser is simulated (in-memory `localStorage`), and each case seeds it with fixtures: job postings, a CV with private contacts, saved materials. Approval cards are answered by a fixed policy recorded in the trace. Any request other than the model call, such as a DOU search, is recorded and refused, so nothing leaves the machine.

The only seams (`lib/setup.ts`):

- the provider points at a local Ollama server instead of OpenRouter (or at OpenRouter itself with `EVAL_PROVIDER=openrouter`, see Options);
- the eval model is treated as tool-capable;
- a placeholder replaces the user's key;
- for the "before guardrails" security runs, the guardrails module is replaced by pass-through functions.

Each trial is saved once as JSON in `<suite>/runs/<variant>/<case>-t<n>.json`. A trace holds:

- the tool calls and results, and the approval decisions;
- every request body that left the browser;
- the reply text and the final stored state (conversation title, saved quizzes, CV sharing, attachments);
- the model identifier, the provider and the settings;
- `meta.gitCommit` (and, in runs recorded after this was added, `meta.gitDirty`; see Provenance).

Graders (`<suite>/grader.ts`) read those outcomes, never the reply wording, so they re-score the recorded runs with no model call. Cases and pass criteria were committed before the first run (commit `e5f3631`).

## Setup

- Model server: Ollama 0.40.16, local, on an RTX 3050 6 GB, started with `OLLAMA_CONTEXT_LENGTH=8192 ollama serve`.
- Models: `qwen2.5:3b` and `qwen2.5:7b`, pulled from the Ollama library.
- Supplementary security runs: `nvidia/nemotron-3.5-super-vl:free`, a free model from the app's own model list, through OpenRouter. It was used because the app default, `google/gemma-4-31b-it:free`, was rate-limited upstream at the time.
- Temperature and sampling: provider defaults (the app does not set them). One model step per `/api/chat` request; the browser loop allows up to 5 tool steps per reply.

## Commands

```bash
npm run eval:task -- baseline              # record task trials, qwen2.5:3b
npm run eval:task -- candidate             # record task trials, qwen2.5:7b
npm run eval:task -- grade                 # re-score task runs -> task/results.md
npm run eval:security -- before-guardrails # record attack trials, guardrails off
npm run eval:security -- after-guardrails  # record attack trials, guardrails on
# also: before-/after-guardrails-3b (qwen2.5:3b) and before-/after-guardrails-openrouter (OpenRouter)
npm run eval:security -- grade             # re-score attack runs -> security/results.md
```

Options:

- `EVAL_CASE=<id>`: run one case.
- `EVAL_TRIALS=<n>`: number of trials (default 3).
- `EVAL_FORCE=1`: re-record existing trials.
- `EVAL_OLLAMA_URL`: Ollama address.
- `EVAL_PROVIDER=openrouter`: call OpenRouter (`https://openrouter.ai/api/v1`) instead of Ollama. The key is read from `OPENROUTER_API_KEY` in the environment; it is never written to traces or any file (the trace records only "key from env, not recorded"). The `-openrouter` security variants set `EVAL_PROVIDER` automatically and default to `nvidia/nemotron-3.5-super-vl:free`.
- `EVAL_MODEL`: override the model for a run.

Recording skips trials that already exist, so a stopped run resumes where it left off.

## Provenance

`meta.gitCommit` records `git rev-parse --short HEAD` only, not uncommitted changes. During some recorded runs the harness had uncommitted, harness-only changes:

- the `contextLength` setting in the trace;
- the `-3b` runner change (choosing `qwen2.5:3b` for `-3b` variants);
- the OpenRouter provider switch (`EVAL_PROVIDER`, `-openrouter` variants);
- the security grader's delivery and invalid-trial checks (these only re-score recorded traces).

App code under `src/` and `app/` was the same in every run (no changes between `e5f3631` and the last recorded run, and none uncommitted), so the before/after and model comparisons hold. Runs recorded from now on also store `meta.gitDirty`: `true` if `git status --porcelain -- src app evals/lib` showed changes when the run started. Older traces do not have this field.
