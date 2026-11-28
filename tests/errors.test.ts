import { APICallError, RetryError } from "ai";
import { afterEach, describe, it, expect, vi } from "vitest";
import {
  getProviderErrorDiagnostics,
  mapProviderError,
} from "../src/lib/errors";
import { ClientRateLimitError } from "../src/lib/guardrails";

function makeRetryError(lastError: Error): RetryError {
  return new RetryError({
    message: `Failed after 3 attempts. Last error: ${lastError.message}`,
    reason: "maxRetriesExceeded",
    errors: [lastError],
  });
}

describe("errors", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("extracts safe diagnostics from a RetryError wrapping an APICallError", () => {
    vi.stubEnv("NODE_ENV", "development");
    const apiKey = "sk-or-v1-sensitive-test-key";
    const apiError = new APICallError({
      message: `Provider unavailable for ${apiKey}; Authorization: Bearer hidden-token`,
      url: "https://openrouter.ai/api/v1/chat/completions",
      requestBodyValues: { private: "request body" },
      statusCode: 503,
      responseHeaders: { authorization: apiKey },
      responseBody: "full response body",
      data: {
        error: {
          code: "upstream_error",
          type: "server_error",
        },
      },
    });

    const diagnostics = getProviderErrorDiagnostics(
      makeRetryError(apiError),
      apiKey,
    );

    expect(diagnostics).toEqual({
      errorClass: "RetryError",
      errorName: "AI_RetryError",
      underlyingErrorClass: "APICallError",
      underlyingErrorName: "AI_APICallError",
      statusCode: 503,
      code: "upstream_error",
      type: "server_error",
      message:
        "Provider unavailable for [REDACTED]; Authorization: [REDACTED]",
    });
    expect(JSON.stringify(diagnostics)).not.toContain(apiKey);
    expect(JSON.stringify(diagnostics)).not.toContain("request body");
    expect(JSON.stringify(diagnostics)).not.toContain("full response body");
  });

  it("extracts diagnostics when a non-retryable 400 APICallError is passed directly", () => {
    vi.stubEnv("NODE_ENV", "development");
    const apiError = new APICallError({
      message: "Provider returned error",
      url: "https://openrouter.ai/api/v1/chat/completions",
      requestBodyValues: {},
      statusCode: 400,
      data: {
        error: {
          message: "Provider returned error",
          code: "invalid_tool_schema",
          type: "invalid_request_error",
        },
      },
    });

    expect(getProviderErrorDiagnostics(apiError)).toEqual({
      errorClass: "APICallError",
      errorName: "AI_APICallError",
      statusCode: 400,
      code: "invalid_tool_schema",
      type: "invalid_request_error",
      message: "Provider returned error",
    });
  });

  it("extracts nested provider details and only the allowlisted request ID header", () => {
    vi.stubEnv("NODE_ENV", "development");
    const apiError = new APICallError({
      message: "Provider returned error",
      url: "https://openrouter.ai/api/v1/chat/completions",
      requestBodyValues: { notLogged: true },
      statusCode: 400,
      responseHeaders: {
        "X-Request-ID": "req-safe-123",
        authorization: "Bearer do-not-log",
        "content-type": "application/json",
      },
      responseBody: JSON.stringify({
        error: {
          message: "Provider returned error",
          code: 400,
          metadata: {
            raw: JSON.stringify({
              error: {
                message: "Unsupported schema keyword",
                code: "invalid_schema",
                type: "invalid_request_error",
                param: "tools[0].function.parameters",
              },
            }),
          },
        },
      }),
      data: {
        error: {
          message: "Provider returned error",
          code: 400,
        },
      },
    });

    const diagnostics = getProviderErrorDiagnostics(apiError);

    expect(diagnostics).toEqual({
      errorClass: "APICallError",
      errorName: "AI_APICallError",
      statusCode: 400,
      code: "invalid_schema",
      type: "invalid_request_error",
      param: "tools[0].function.parameters",
      message: "Unsupported schema keyword",
      requestId: "req-safe-123",
    });
    expect(JSON.stringify(diagnostics)).not.toContain("do-not-log");
    expect(JSON.stringify(diagnostics)).not.toContain("content-type");
    expect(JSON.stringify(diagnostics)).not.toContain("notLogged");
  });

  it("logs only a sanitized, length-limited response body when it has no structured error", () => {
    vi.stubEnv("NODE_ENV", "development");
    const apiKey = "sk-or-v1-sensitive-test-key";
    const rawResponseBody = `upstream failure ${apiKey} Authorization: Bearer hidden-token ${"x".repeat(700)}`;
    const apiError = new APICallError({
      message: "Provider returned error",
      url: "https://openrouter.ai/api/v1/chat/completions",
      requestBodyValues: {},
      statusCode: 400,
      responseBody: rawResponseBody,
      responseHeaders: { "x-openrouter-request-id": "req-safe-456" },
    });

    const diagnostics = getProviderErrorDiagnostics(apiError, apiKey);

    expect(diagnostics?.responseBody).toContain("[REDACTED]");
    expect(diagnostics?.responseBody?.length).toBeLessThanOrEqual(500);
    expect(diagnostics?.responseBody).not.toContain(apiKey);
    expect(diagnostics?.responseBody).not.toContain("hidden-token");
    expect(diagnostics?.requestId).toBe("req-safe-456");
  });

  it("does not produce provider diagnostics for an ordinary Error", () => {
    vi.stubEnv("NODE_ENV", "development");

    expect(getProviderErrorDiagnostics(new Error("ordinary failure"))).toBeUndefined();
  });

  it("omits unavailable optional provider fields", () => {
    vi.stubEnv("NODE_ENV", "development");
    const apiError = new APICallError({
      message: "Upstream failure",
      url: "https://openrouter.ai/api/v1/chat/completions",
      requestBodyValues: {},
      data: { error: {} },
    });

    expect(getProviderErrorDiagnostics(makeRetryError(apiError))).toEqual({
      errorClass: "RetryError",
      errorName: "AI_RetryError",
      underlyingErrorClass: "APICallError",
      underlyingErrorName: "AI_APICallError",
      message: "Upstream failure",
    });
  });

  it("does not expose detailed diagnostics in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    const apiError = new APICallError({
      message: "Provider unavailable",
      url: "https://openrouter.ai/api/v1/chat/completions",
      requestBodyValues: {},
      statusCode: 503,
      data: { error: { code: "upstream_error", type: "server_error" } },
    });

    expect(getProviderErrorDiagnostics(makeRetryError(apiError))).toBeUndefined();
  });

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

  it("keeps the app's own rate-limit message and wait time instead of the provider text", () => {
    const own = "Rate limit reached (15 requests per minute). Please wait 42s before sending another message.";
    const mapped = mapProviderError(new ClientRateLimitError(own, 42_000));
    expect(mapped).toMatchObject({ kind: "rate_limit", message: own });
    expect(mapped.message).not.toContain("select another free model");
  });
});
