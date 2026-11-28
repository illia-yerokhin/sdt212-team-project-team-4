const KEY_PATTERN = /\bsk-(?:or-v1-)?[A-Za-z0-9._-]{8,}\b/g;
const BEARER_PATTERN = /\bBearer\s+sk-[A-Za-z0-9._-]{8,}\b/gi;

export function scrubSensitiveOutput(text: string, userApiKey?: string): string {
  if (!text) return text;

  let scrubbed = text;
  if (userApiKey && userApiKey.trim().length >= 4) {
    scrubbed = scrubbed.split(userApiKey.trim()).join("[REDACTED]");
  }

  scrubbed = scrubbed.replace(BEARER_PATTERN, "Bearer [REDACTED]");
  scrubbed = scrubbed.replace(KEY_PATTERN, "[REDACTED]");
  return scrubbed;
}

/**
 * Scrubs key-like strings anywhere inside a tool result (strings, arrays, plain
 * objects) before it is shown, stored or sent back to the model. Returns a copy;
 * the input is not changed.
 */
export function scrubSensitiveValue<T>(value: T, userApiKey?: string, depth = 0): T {
  if (typeof value === "string") return scrubSensitiveOutput(value, userApiKey) as T;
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
