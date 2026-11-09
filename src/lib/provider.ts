import { createOpenAI } from "@ai-sdk/openai";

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

export function validateKeyFormat(key: string): { valid: boolean; warning?: string } {
  const trimmed = key.trim();
  if (!trimmed) {
    return { valid: false };
  }
  // OpenRouter keys typically start with "sk-or-"
  if (!trimmed.startsWith("sk-or-")) {
    return {
      valid: true,
      warning: "OpenRouter keys usually begin with 'sk-or-'. Please ensure you copied the key from openrouter.ai/keys.",
    };
  }
  return { valid: true };
}
