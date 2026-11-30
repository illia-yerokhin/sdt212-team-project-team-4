import { z } from "zod";

export const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";

export function normalizeApiBaseUrl(value: string): string {
  const url = new URL(value.trim());
  const host = url.hostname.toLowerCase();
  if (url.protocol !== "https:" || (url.port && url.port !== "443") || url.username || url.password || url.search || url.hash
    || !host.includes(".") || /[:\[\]]/.test(host) || /^[\d.]+$/.test(host)
    || /(?:^|\.)(?:localhost|local|internal|test|invalid|example)$/.test(host)) {
    throw new Error("Use a public HTTPS API Base URL on port 443, without credentials, query parameters or fragments.");
  }
  const base = url.toString().replace(/\/+$/, "");
  if (/\/(?:chat\/completions|models|responses)$/i.test(url.pathname.replace(/\/+$/, ""))) {
    throw new Error("Enter the API base, such as https://api.your-provider.com/v1, without /models or /chat/completions.");
  }
  return base;
}

const BaseUrlSchema = z.string().trim().min(1).max(500).transform((value, context) => {
  try { return normalizeApiBaseUrl(value); }
  catch { context.addIssue({ code: z.ZodIssueCode.custom, message: "Enter a public HTTPS API base without credentials, query parameters or endpoint paths." }); return z.NEVER; }
});

export const ProviderConnectionSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("openrouter") }).strict(),
  z.object({ kind: z.literal("custom"), baseUrl: BaseUrlSchema, supportsTools: z.boolean().default(false) }).strict(),
]);
export type ProviderConnection = z.infer<typeof ProviderConnectionSchema>;
export const DEFAULT_CONNECTION: ProviderConnection = { kind: "openrouter" };
export const ModelIdSchema = z.string().trim().min(1).max(200).regex(/^[A-Za-z0-9][A-Za-z0-9._:/@+-]*$/, "Enter the exact model ID from your provider.");

export function connectionIdentity(connection: ProviderConnection = DEFAULT_CONNECTION): string {
  return connection.kind === "openrouter" ? "openrouter" : `custom:${normalizeApiBaseUrl(connection.baseUrl)}`;
}

export function validateKeyFormat(key: string, connection: ProviderConnection = DEFAULT_CONNECTION): { valid: boolean; warning?: string } {
  if (!key.trim() || /[\r\n]/.test(key)) return { valid: false };
  return connection.kind === "openrouter" && !key.trim().startsWith("sk-or-")
    ? { valid: true, warning: "OpenRouter keys usually begin with 'sk-or-'. For another service, configure a compatible API in Settings." }
    : { valid: true };
}
