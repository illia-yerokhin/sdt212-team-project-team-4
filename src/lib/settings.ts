import { DEFAULT_CONNECTION, ProviderConnectionSchema, type ProviderConnection } from "./providerConfig";

export const SETTINGS_CHANGED_EVENT = "job-search-settings-changed";

export interface ModelOption {
  id: string;
  name: string;
  isFree?: boolean;
  tools?: boolean;
  description?: string;
}

export const DEFAULT_MODELS: ModelOption[] = [
  {
    id: "google/gemma-4-31b-it:free",
    name: "Google Gemma 4 31B IT (Free)",
    isFree: true,
    tools: true,
    description: "High-performance instruction-tuned free model from Google.",
  },
  {
    id: "liquid/lfm-3-1.7b:free",
    name: "Liquid LFM 3 1.7B (Free)",
    isFree: true,
    tools: true,
    description: "Fast, lightweight free model from Liquid AI.",
  },
  {
    id: "nvidia/nemotron-3.5-super-vl:free",
    name: "NVIDIA Nemotron 3.5 Super VL (Free)",
    isFree: true,
    tools: true,
    description: "Vision-language reasoning free model from NVIDIA.",
  },
  {
    id: "nvidia/nemotron-3-ultra-550b-a55b:free",
    name: "NVIDIA Nemotron 3 Ultra 550B (Free)",
    isFree: true,
    tools: true,
    description: "Ultra-scale 550B parameter free model from NVIDIA.",
  },
  {
    id: "openai/gpt-4o-mini",
    name: "GPT-4o Mini (OpenAI)",
    isFree: false,
    tools: true,
    description: "Fast and accurate. Requires OpenRouter balance. Full tool calling.",
  },
  {
    id: "anthropic/claude-3.5-haiku",
    name: "Claude 3.5 Haiku (Anthropic)",
    isFree: false,
    tools: true,
    description: "High-intelligence model. Requires OpenRouter balance. Full tool calling.",
  },
];

export interface AppSettings {
  selectedModel: string;
  rememberKey: boolean;
  theme?: "light" | "dark";
  connection: ProviderConnection;
}

export const DEFAULT_SETTINGS: AppSettings = {
  selectedModel: "google/gemma-4-31b-it:free",
  rememberKey: false,
  theme: "light",
  connection: DEFAULT_CONNECTION,
};

const SETTINGS_KEY = "job_search_assistant_settings_v1";

function getLocal(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function getSettings(): AppSettings {
  const local = getLocal();
  if (!local) return { ...DEFAULT_SETTINGS };

  try {
    const raw = local.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) {
      return { ...DEFAULT_SETTINGS };
    }
    const connection = ProviderConnectionSchema.safeParse(parsed.connection ?? DEFAULT_CONNECTION);
    return {
      selectedModel: typeof parsed.selectedModel === "string" ? parsed.selectedModel : DEFAULT_SETTINGS.selectedModel,
      rememberKey: Boolean(parsed.rememberKey),
      theme: parsed.theme === "dark" ? "dark" : "light",
      connection: connection.success ? connection.data : DEFAULT_CONNECTION,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: Partial<AppSettings>): boolean {
  const local = getLocal();
  if (!local) return false;

  try {
    const current = getSettings();
    const updated: AppSettings = {
      ...current,
      ...settings,
    };
    local.setItem(SETTINGS_KEY, JSON.stringify(updated));
    if (typeof window.dispatchEvent === "function") window.dispatchEvent(new Event(SETTINGS_CHANGED_EVENT));
    return true;
  } catch {
    return false;
  }
}

export function isModelToolCapable(modelId: string, connection: ProviderConnection = DEFAULT_CONNECTION): boolean {
  if (connection.kind === "custom") return connection.supportsTools;
  const found = DEFAULT_MODELS.find((m) => m.id === modelId);
  if (!found) {
    // Custom model ID: tools unknown / not guaranteed
    return false;
  }
  return Boolean(found.tools);
}
