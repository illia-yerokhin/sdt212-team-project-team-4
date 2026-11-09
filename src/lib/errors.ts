import { ChatError, ErrorKind } from "./types";

export function mapProviderError(
  statusCodeOrError: number | Error | unknown,
  keyToScrub?: string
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

  return { kind, message: scrub(message), isKeyError };
}
