import { APICallError, RetryError } from "ai";
import { ChatError, ErrorKind } from "./types";

export interface ProviderErrorDiagnostics {
  errorClass: "APICallError" | "RetryError";
  errorName: string;
  underlyingErrorClass?: "APICallError";
  underlyingErrorName?: string;
  statusCode?: number;
  code?: string | number;
  type?: string;
  param?: string;
  message?: string;
  requestId?: string;
  responseBody?: string;
}

const MAX_DIAGNOSTIC_JSON_BYTES = 32_000;
const MAX_DIAGNOSTIC_BODY_LENGTH = 500;
const ERROR_FIELDS = ["message", "code", "type", "param"] as const;

type ErrorRecord = Record<string, unknown>;

function isRecord(value: unknown): value is ErrorRecord {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function sanitizeDiagnosticValue(
  value: string,
  keyToScrub?: string,
  maxLength = 200,
): string | undefined {
  const scrubbed = keyToScrub
    ? value.split(keyToScrub).join("[REDACTED]")
    : value;
  const sanitized = scrubbed
    .replace(/\bAuthorization\s*:\s*(?:Bearer\s+)?[^\s,;]+/gi, "Authorization: [REDACTED]")
    .replace(
      /(["']authorization["']\s*:\s*["']?)(?:Bearer\s+)?[^"',\s}\]]+/gi,
      "$1[REDACTED]",
    )
    .replace(
      /(["']?(?:api[_-]?key|access[_-]?token|token)["']?\s*:\s*["']?)(?:Bearer\s+)?[^"',\s}\]]+/gi,
      "$1[REDACTED]",
    )
    .replace(/\bBearer\s+[^\s,;]+/gi, "Bearer [REDACTED]")
    .replace(/\bsk-[A-Za-z0-9._-]+/gi, "[REDACTED]")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .trim()
    .slice(0, maxLength);

  return sanitized || undefined;
}

function parseDiagnosticJson(value: string): unknown {
  if (value.length > MAX_DIAGNOSTIC_JSON_BYTES) {
    return undefined;
  }

  try {
    return JSON.parse(value);
  } catch {
    return undefined;
  }
}

function collectErrorRecords(
  value: unknown,
  records: ErrorRecord[],
  seen: Set<object>,
  depth = 0,
): void {
  if (depth > 8 || records.length >= 100) {
    return;
  }

  if (typeof value === "string") {
    const parsed = parseDiagnosticJson(value);
    if (parsed !== undefined) {
      collectErrorRecords(parsed, records, seen, depth + 1);
    }
    return;
  }

  if (!isRecord(value) || seen.has(value)) {
    return;
  }
  seen.add(value);

  for (const key of ["raw", "error", "metadata", "cause", "details"]) {
    if (key in value) {
      collectErrorRecords(value[key], records, seen, depth + 1);
    }
  }

  if (
    typeof value.message === "string" ||
    typeof value.code === "string" ||
    typeof value.code === "number" ||
    typeof value.type === "string" ||
    typeof value.param === "string"
  ) {
    records.push(value);
  }
}

function getErrorField<T>(
  records: ErrorRecord[],
  field: (typeof ERROR_FIELDS)[number],
  isExpectedValue: (value: unknown) => value is T,
): T | undefined {
  for (const record of records) {
    if (isExpectedValue(record[field])) {
      return record[field];
    }
  }
  return undefined;
}

function getRequestId(
  responseHeaders: Record<string, string> | undefined,
  keyToScrub?: string,
): string | undefined {
  if (!responseHeaders) {
    return undefined;
  }

  const requestId = Object.entries(responseHeaders).find(([name]) =>
    ["x-request-id", "x-openrouter-request-id"].includes(name.toLowerCase()),
  )?.[1];

  return typeof requestId === "string"
    ? sanitizeDiagnosticValue(requestId, keyToScrub, 128)
    : undefined;
}

export function getProviderErrorDiagnostics(
  error: unknown,
  keyToScrub?: string,
): ProviderErrorDiagnostics | undefined {
  if (process.env.NODE_ENV !== "development") {
    return undefined;
  }

  const retryError = RetryError.isInstance(error) ? error : undefined;
  const apiCallError = retryError ? retryError.lastError : error;
  if (!APICallError.isInstance(apiCallError)) {
    return undefined;
  }

  const diagnostics: ProviderErrorDiagnostics = {
    errorClass: retryError ? "RetryError" : "APICallError",
    errorName: retryError ? retryError.name : apiCallError.name,
  };
  if (retryError) {
    diagnostics.underlyingErrorClass = "APICallError";
    diagnostics.underlyingErrorName = apiCallError.name;
  }

  if (typeof apiCallError.statusCode === "number") {
    diagnostics.statusCode = apiCallError.statusCode;
  }

  const errorRecords: ErrorRecord[] = [];
  const seen = new Set<object>();
  const responseBody = apiCallError.responseBody;
  if (responseBody) {
    const parsedBody = parseDiagnosticJson(responseBody);
    if (parsedBody !== undefined) {
      collectErrorRecords(parsedBody, errorRecords, seen);
    }
  }
  collectErrorRecords(apiCallError.data, errorRecords, seen);

  const code = getErrorField(
    errorRecords,
    "code",
    (value): value is string | number =>
      typeof value === "string" || typeof value === "number",
  );
  if (typeof code === "string") {
    diagnostics.code = sanitizeDiagnosticValue(code, keyToScrub);
  } else if (typeof code === "number") {
    diagnostics.code = code;
  }

  for (const field of ["type", "param"] as const) {
    const value = getErrorField(
      errorRecords,
      field,
      (candidate): candidate is string => typeof candidate === "string",
    );
    if (value) {
      diagnostics[field] = sanitizeDiagnosticValue(value, keyToScrub);
    }
  }

  const providerMessage = getErrorField(
    errorRecords,
    "message",
    (value): value is string => typeof value === "string",
  );
  if (providerMessage) {
    diagnostics.message = sanitizeDiagnosticValue(providerMessage, keyToScrub);
  } else {
    diagnostics.message = sanitizeDiagnosticValue(apiCallError.message, keyToScrub);
  }

  const requestId = getRequestId(apiCallError.responseHeaders, keyToScrub);
  if (requestId) {
    diagnostics.requestId = requestId;
  }

  if (errorRecords.length === 0 && responseBody) {
    diagnostics.responseBody = sanitizeDiagnosticValue(
      responseBody,
      keyToScrub,
      MAX_DIAGNOSTIC_BODY_LENGTH,
    );
  }

  return diagnostics;
}

export function mapProviderError(
  statusCodeOrError: number | Error | unknown,
  keyToScrub?: string,
  customProvider = false,
): ChatError {
  let kind: ErrorKind = "general_error";
  let message = "An unexpected error occurred. Please try again.";
  let isKeyError = false;

  const scrub = (str: string): string => {
    if (!keyToScrub || keyToScrub.length < 4) return str;
    return str.split(keyToScrub).join("[REDACTED]");
  };

  // 1. Direct status code
  if (typeof statusCodeOrError === "number") {
    switch (statusCodeOrError) {
      case 401:
      case 403:
        kind = "invalid_key";
        message = "Your OpenRouter API key is invalid, expired, or revoked. Please verify or update your key in Settings.";
        isKeyError = true;
        break;
      case 402:
        kind = "no_credit";
        message = "Insufficient credits for the selected model. Please switch to a free model (e.g. google/gemma-4-31b-it:free) in Settings or add balance to your OpenRouter account.";
        isKeyError = true;
        break;
      case 429:
        kind = "rate_limit";
        message = "Rate limit reached for this model or key. Please wait a moment before retrying, or select another free model in Settings.";
        break;
      case 404:
        kind = "provider_unavailable";
        message = "The selected model was not found or has no active endpoints on OpenRouter. Please select another model in Settings.";
        break;
      default:
        if (statusCodeOrError >= 500 && statusCodeOrError < 600) {
          kind = "provider_unavailable";
          message = "The model provider is temporarily unavailable or experiencing high load. Please try again in a few moments.";
        } else if (statusCodeOrError === 400 || statusCodeOrError === 413) {
          kind = "validation_error";
          message = "The request was invalid or exceeded size limits. Please shorten your message or start a new conversation.";
        }
        break;
    }
  } else if ((statusCodeOrError as any)?.name === "ClientRateLimitError") {
    // The app's own burst limit (guardrails): keep its message and wait time.
    kind = "rate_limit";
    message = String((statusCodeOrError as Error).message);
  } else if (statusCodeOrError instanceof Error || typeof statusCodeOrError === "object") {
    const errObj = statusCodeOrError as any;
    const rawMsg = errObj?.message || (typeof statusCodeOrError === "string" ? statusCodeOrError : "");
    const errorMsg = String(rawMsg).toLowerCase();
    const statusCode = errObj?.statusCode || errObj?.status;

    if (statusCode === 401 || statusCode === 403 || errorMsg.includes("401") || errorMsg.includes("403") || errorMsg.includes("unauthorized") || errorMsg.includes("forbidden") || errorMsg.includes("invalid api key") || errorMsg.includes("user key")) {
      kind = "invalid_key";
      message = "Your OpenRouter API key is invalid, expired, or revoked. Please verify or update your key in Settings.";
      isKeyError = true;
    } else if (
      statusCode === 402 ||
      errorMsg.includes("402") ||
      errorMsg.includes("credit") ||
      errorMsg.includes("balance") ||
      errorMsg.includes("payment") ||
      errorMsg.includes("quota") ||
      errorMsg.includes("insufficient")
    ) {
      kind = "no_credit";
      message = "Insufficient credits for the selected model. Please switch to a free model in Settings (e.g. google/gemma-4-31b-it:free) or add balance to your OpenRouter account.";
      isKeyError = true;
    } else if (statusCode === 429 || errorMsg.includes("429") || errorMsg.includes("rate limit") || errorMsg.includes("too many requests")) {
      kind = "rate_limit";
      message = "Rate limit reached for this model or key. Please wait a moment before retrying, or select another free model in Settings.";
    } else if (statusCode === 404 || errorMsg.includes("not found") || errorMsg.includes("no endpoints")) {
      kind = "provider_unavailable";
      message = "The selected model is currently unavailable on OpenRouter. Please select another model in Settings.";
    } else if (
      errorMsg.includes("network") ||
      errorMsg.includes("fetch failed") ||
      errorMsg.includes("enotfound") ||
      errorMsg.includes("econnrefused") ||
      errorMsg.includes("failed to fetch")
    ) {
      kind = "network_error";
      message = "Network connection failed. Please check your internet connection and try again.";
    } else if ((statusCode && statusCode >= 500) || errorMsg.includes("500") || errorMsg.includes("502") || errorMsg.includes("503") || errorMsg.includes("504")) {
      kind = "provider_unavailable";
      message = "The model provider is temporarily unavailable or experiencing high load. Please try again in a few moments.";
    } else if (rawMsg && rawMsg !== "An error occurred." && rawMsg !== "Stream error") {
      // Use the actual informative error message from the provider instead of a generic placeholder
      kind = "general_error";
      message = scrub(rawMsg);
    }
  }

  if (customProvider) {
    const messages: Partial<Record<ErrorKind, string>> = {
      invalid_key: "The API key was rejected by the selected provider. Check the key and API Base URL in Settings.",
      no_credit: "The selected provider reported a billing or quota limit. Check your account and model access.",
      rate_limit: "The selected provider rate-limited this request. Wait and try again.",
      provider_unavailable: "The API endpoint or model is unavailable. Check the API Base URL and exact model ID in Settings.",
      general_error: "The API request failed. Check the Base URL, model ID and compatibility with Chat Completions.",
    };
    message = messages[kind] ?? message;
  }
  return { kind, message: scrub(message), isKeyError };
}
