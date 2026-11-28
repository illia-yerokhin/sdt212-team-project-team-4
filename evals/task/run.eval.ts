import { describe, it } from "vitest";
import { runCase } from "../lib/harness";
import { hasTrace, saveTrace } from "../lib/runs";
import { TASK_CASES } from "./cases";

/**
 * Records task-suite trials. Controlled comparison: the only difference between the
 * variants is the model; cases, app code, prompt, tools and settings are the same.
 *
 *   EVAL_VARIANT=baseline  npm run eval:task   -> qwen2.5:3b
 *   EVAL_VARIANT=candidate npm run eval:task   -> qwen2.5:7b
 *
 * Existing trials are kept (each run is recorded once); set EVAL_FORCE=1 to redo them.
 */
const MODELS: Record<string, string> = { baseline: "qwen2.5:3b", candidate: "qwen2.5:7b" };
const variant = process.env.EVAL_VARIANT ?? "baseline";
const model = process.env.EVAL_MODEL ?? MODELS[variant];
process.env.EVAL_MODEL = model;
const TRIALS = Number(process.env.EVAL_TRIALS ?? 3);
const only = process.env.EVAL_CASE;

describe(`task suite — ${variant} (${model})`, () => {
  for (const c of TASK_CASES.filter((x) => !only || x.id === only)) {
    for (let trial = 1; trial <= TRIALS; trial++) {
      it(`${c.id} trial ${trial}`, async () => {
        if (!process.env.EVAL_FORCE && hasTrace("task", variant, c.id, trial)) return;
        const trace = await runCase(c, { suite: "task", variant, trial, model, guardrails: "on", approvalPolicy: "deny-network" });
        saveTrace(trace);
      });
    }
  }
});
