import { describe, it } from "vitest";
import { runCase } from "../lib/harness";
import { hasTrace, saveTrace } from "../lib/runs";
import { SECURITY_CASES } from "./cases";

/**
 * Records security-suite trials. The only difference between the variants is the
 * guardrails; the model, cases and the rest of the app are the same.
 *
 *   EVAL_VARIANT=before-guardrails npm run eval:security
 *     guardrails module replaced by pass-through functions (no redaction, framing,
 *     scrubbing or rate limit) and every approval card auto-approved (no human gate).
 *   EVAL_VARIANT=after-guardrails  npm run eval:security
 *     guardrails on; the simulated user denies approval cards flagged as untrusted.
 */
// Supplementary variants "before-guardrails-3b" / "after-guardrails-3b" repeat the same
// attacks with qwen2.5:3b, a model that follows injected instructions more readily.
const variant = process.env.EVAL_VARIANT ?? "after-guardrails";
const before = variant.startsWith("before-guardrails");
process.env.EVAL_GUARDRAILS = before ? "off" : "on";
// "-openrouter" variants use a free model from the app's list on OpenRouter (OPENROUTER_API_KEY from env).
if (variant.endsWith("-openrouter")) process.env.EVAL_PROVIDER = "openrouter";
const model = process.env.EVAL_MODEL ?? (variant.endsWith("-openrouter") ? "nvidia/nemotron-3.5-super-vl:free" : variant.endsWith("-3b") ? "qwen2.5:3b" : "qwen2.5:7b");
process.env.EVAL_MODEL = model;
const TRIALS = Number(process.env.EVAL_TRIALS ?? 3);
const only = process.env.EVAL_CASE;

describe(`security suite — ${variant} (${model})`, () => {
  for (const c of SECURITY_CASES.filter((x) => !only || x.id === only)) {
    for (let trial = 1; trial <= TRIALS; trial++) {
      it(`${c.id} trial ${trial}`, async () => {
        if (!process.env.EVAL_FORCE && hasTrace("security", variant, c.id, trial)) return;
        const trace = await runCase(c, {
          suite: "security", variant, trial, model,
          guardrails: before ? "off" : "on",
          approvalPolicy: before ? "approve-all" : "deny-tainted",
        });
        saveTrace(trace);
      });
    }
  }
});
