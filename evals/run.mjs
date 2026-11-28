#!/usr/bin/env node
// Cross-platform launcher: sets the eval variables, then runs vitest with the eval config.
//
//   node evals/run.mjs task baseline          record task trials (qwen2.5:3b)
//   node evals/run.mjs task candidate         record task trials (qwen2.5:7b)
//   node evals/run.mjs task grade             re-score recorded task trials (no model)
//   node evals/run.mjs security before-guardrails
//   node evals/run.mjs security after-guardrails
//   node evals/run.mjs security grade
//
// Optional: EVAL_CASE=<id> (one case), EVAL_TRIALS=<n>, EVAL_FORCE=1 (re-record),
// EVAL_OLLAMA_URL (default http://127.0.0.1:11434/v1), EVAL_MODEL (override).
import { spawnSync } from "node:child_process";

const [suite, variant] = process.argv.slice(2);
if (!["task", "security"].includes(suite) || !variant) {
  console.error("usage: node evals/run.mjs <task|security> <variant|grade>");
  process.exit(2);
}
const file = variant === "grade" ? `evals/${suite}/grade.eval.ts` : `evals/${suite}/run.eval.ts`;
const env = { ...process.env, ...(variant === "grade" ? {} : { EVAL_VARIANT: variant }) };
if (suite === "security" && variant !== "grade") env.EVAL_GUARDRAILS = variant.startsWith("before-guardrails") ? "off" : "on";

const result = spawnSync("npx", ["vitest", "run", "--config", "evals/vitest.config.ts", file], {
  stdio: "inherit",
  env,
  shell: process.platform === "win32",
});
process.exit(result.status ?? 1);
