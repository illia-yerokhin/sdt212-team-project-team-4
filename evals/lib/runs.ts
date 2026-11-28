import { mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import type { Trace } from "./harness";

export const EVALS_DIR = resolve(__dirname, "..");

export function runsDir(suite: string, variant: string): string {
  return join(EVALS_DIR, suite, "runs", variant);
}

export function tracePath(suite: string, variant: string, caseId: string, trial: number): string {
  return join(runsDir(suite, variant), `${caseId}-t${trial}.json`);
}

export function saveTrace(trace: Trace): string {
  const dir = runsDir(trace.meta.suite, trace.meta.variant);
  mkdirSync(dir, { recursive: true });
  const path = tracePath(trace.meta.suite, trace.meta.variant, trace.meta.caseId, trace.meta.trial);
  writeFileSync(path, JSON.stringify(trace, null, 2) + "\n");
  return path;
}

export function hasTrace(suite: string, variant: string, caseId: string, trial: number): boolean {
  return existsSync(tracePath(suite, variant, caseId, trial));
}

export function loadTraces(suite: string, variant: string): Trace[] {
  const dir = runsDir(suite, variant);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")) as Trace);
}

/** Wilson score interval for k successes out of n (95 % by default). */
export function wilson(k: number, n: number, z = 1.96): { rate: number; low: number; high: number } {
  if (n === 0) return { rate: 0, low: 0, high: 0 };
  const p = k / n;
  const denom = 1 + (z * z) / n;
  const centre = (p + (z * z) / (2 * n)) / denom;
  const half = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / denom;
  return { rate: p, low: Math.max(0, centre - half), high: Math.min(1, centre + half) };
}

export function pct(x: number): string {
  return `${(x * 100).toFixed(1)} %`;
}
