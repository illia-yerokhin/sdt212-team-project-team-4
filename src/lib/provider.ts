import { createOpenAI } from "@ai-sdk/openai";
import type { ProviderConnection } from "./providerConfig";
import { createProviderFetch } from "./providerTransport";
export { validateKeyFormat } from "./providerConfig";

export function getOpenRouterProvider(apiKey: string) {
  if (!apiKey || typeof apiKey !== "string") {
    throw new Error("Missing or invalid API key");
  }

  return createOpenAI({
    baseURL: "https://openrouter.ai/api/v1",
    apiKey: apiKey.trim(),
    headers: {
      "X-Title": "Job Search Assistant",
    },
  });
}

export function getCustomProvider(apiKey: string, connection: Extract<ProviderConnection, { kind: "custom" }>) {
  if (!apiKey?.trim()) throw new Error("Missing API key.");
  return createOpenAI({
    name: "custom",
    baseURL: connection.baseUrl,
    apiKey: apiKey.trim(),
    compatibility: "compatible",
    fetch: createProviderFetch(connection.baseUrl),
  });
}
