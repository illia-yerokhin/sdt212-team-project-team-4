import { describe, it, expect } from "vitest";
import { mapProviderError } from "../src/lib/errors";

describe("errors", () => {
  it("maps 401 and 403 to invalid_key with isKeyError=true", () => {
    const err401 = mapProviderError(401);
    expect(err401.kind).toBe("invalid_key");
    expect(err401.isKeyError).toBe(true);
    expect(err401.message).toContain("Settings");

    const err403 = mapProviderError(403);
    expect(err403.kind).toBe("invalid_key");
    expect(err403.isKeyError).toBe(true);
  });

  it("maps 402 to no_credit with isKeyError=true", () => {
    const err402 = mapProviderError(402);
    expect(err402.kind).toBe("no_credit");
    expect(err402.isKeyError).toBe(true);
    expect(err402.message.toLowerCase()).toContain("credit");
  });

  it("maps 429 to rate_limit", () => {
    const err429 = mapProviderError(429);
    expect(err429.kind).toBe("rate_limit");
    expect(err429.isKeyError).toBe(false);
    expect(err429.message.toLowerCase()).toContain("rate limit");
  });

  it("maps 5xx status codes to provider_unavailable", () => {
    const err500 = mapProviderError(500);
    expect(err500.kind).toBe("provider_unavailable");

    const err503 = mapProviderError(503);
    expect(err503.kind).toBe("provider_unavailable");
  });

  it("maps network failures to network_error", () => {
    const netErr = mapProviderError(new Error("fetch failed: ENOTFOUND"));
    expect(netErr.kind).toBe("network_error");
    expect(netErr.message.toLowerCase()).toContain("network");
  });

  it("never includes the API key in the mapped message", () => {
    const dummyKey = "sk-or-v1-secret-1234567890abcdef";
    const mapped = mapProviderError(new Error(`Failed with key ${dummyKey}`), dummyKey);
    expect(mapped.message).not.toContain(dummyKey);
  });
});
