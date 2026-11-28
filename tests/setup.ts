import { beforeEach } from "vitest";
import { defaultClientRateLimiter } from "../src/lib/guardrails/rateLimiter";

// The client rate limiter is shared module state; each test starts with an empty window.
beforeEach(() => {
  defaultClientRateLimiter.reset();
});
