// A key-like token: "sk-" followed by at least 20 key characters, at least one of them
// a digit. Real OpenRouter/OpenAI keys are long and contain digits; ordinary words and
// company slugs such as "sk-solutions" or "sk-learn" do not match.
const KEY_PATTERN = /\bsk-(?=[A-Za-z0-9._-]*\d)[A-Za-z0-9._-]{20,}/g;
const BEARER_PATTERN = /\bBearer\s+sk-[A-Za-z0-9._-]{8,}/gi;
const URL_PATTERN = /^https?:\/\/\S+$/i;

function removeExactKey(text: string, userApiKey?: string): string {
  if (!userApiKey || userApiKey.trim().length < 4) return text;
  return text.split(userApiKey.trim()).join("[REDACTED]");
}

export function scrubSensitiveOutput(text: string, userApiKey?: string): string {
  if (!text) return text;

  let scrubbed = removeExactKey(text, userApiKey);
  scrubbed = scrubbed.replace(BEARER_PATTERN, "Bearer [REDACTED]");
  scrubbed = scrubbed.replace(KEY_PATTERN, "[REDACTED]");
  return scrubbed;
}

/**
 * Scrubs key-like strings anywhere inside a tool result (strings, arrays, plain
 * objects) before it is shown, stored or sent back to the model. Returns a copy;
 * the input is not changed. A value that is a single URL only loses the user's exact
 * key, so source links and IDs derived from them stay valid.
 */
export function scrubSensitiveValue<T>(value: T, userApiKey?: string, depth = 0): T {
  if (typeof value === "string") {
    return (URL_PATTERN.test(value) ? removeExactKey(value, userApiKey) : scrubSensitiveOutput(value, userApiKey)) as T;
  }
  if (depth > 20 || value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) {
    return value.map((item) => scrubSensitiveValue(item, userApiKey, depth + 1)) as T;
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    out[k] = scrubSensitiveValue(v, userApiKey, depth + 1);
  }
  return out as T;
}
