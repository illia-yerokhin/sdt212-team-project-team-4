import { defineConfig } from "vitest/config";
import path from "path";

// Eval runs and graders. Separate from the unit tests: `npm test` never runs these.
export default defineConfig({
  test: {
    environment: "node",
    globals: true,
    include: ["evals/**/*.eval.ts"],
    setupFiles: ["./evals/lib/setup.ts"],
    testTimeout: 6 * 60 * 60 * 1000,
    hookTimeout: 60_000,
    fileParallelism: false,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "../src"),
      "@/app": path.resolve(__dirname, "../app"),
    },
  },
});
