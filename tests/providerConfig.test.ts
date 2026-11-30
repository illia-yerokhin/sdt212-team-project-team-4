import { beforeEach, describe, expect, it } from "vitest";
import { ProviderConnectionSchema, connectionIdentity, normalizeApiBaseUrl, validateKeyFormat } from "../src/lib/providerConfig";
import { getSettings, saveSettings, isModelToolCapable } from "../src/lib/settings";
import { getKey, saveKey, removeKey } from "../src/lib/keyStore";
import { MemoryStorage } from "./jobsFixture";

const custom = { kind: "custom", baseUrl: "https://api.provider.com/v1", supportsTools: false } as const;

describe("provider settings and credential boundaries", () => {
  beforeEach(() => {
    Object.assign(globalThis, { window: { localStorage: new MemoryStorage(), sessionStorage: new MemoryStorage(), dispatchEvent: () => true } });
  });
  it("normalizes equivalent bases and preserves the supplied version path", () => {
    expect(normalizeApiBaseUrl(" https://API.Provider.com:443/custom/v2/// ")).toBe("https://api.provider.com/custom/v2");
    expect(connectionIdentity({ ...custom, baseUrl: `${custom.baseUrl}/` })).toBe(connectionIdentity(custom));
    expect(validateKeyFormat("provider-specific-key", custom)).toEqual({ valid: true });
    expect(validateKeyFormat("provider-specific-key").warning).toContain("OpenRouter");
  });
  it.each(["http://api.provider.com/v1", "https://localhost/v1", "https://127.1/v1", "https://[::1]/v1", "https://user:pass@api.provider.com/v1", "https://api.provider.com:8080/v1", "https://api.provider.com/v1?key=secret", "https://api.provider.com/v1#secret", "https://api.provider.com/v1/chat/completions", "https://api.provider.com/v1/models"])("rejects an unsafe or endpoint URL: %s", (baseUrl) => {
    expect(ProviderConnectionSchema.safeParse({ ...custom, baseUrl }).success).toBe(false);
  });
  it("does not reuse a legacy OpenRouter key at a manually configured endpoint", () => {
    window.sessionStorage.setItem("job_search_assistant_api_key_v1", "legacy-test-key");
    expect(getKey()).toBe("legacy-test-key");
    saveSettings({ connection: custom, selectedModel: "model-id" });
    expect(getKey()).toBeNull();
    saveSettings({ connection: { kind: "openrouter" } });
    expect(getKey()).toBe("legacy-test-key");
  });
  it("binds new keys to the normalized endpoint, with session and remembered storage", () => {
    saveSettings({ connection: custom, selectedModel: "model-id" });
    for (const remember of [false, true]) {
      saveKey("custom-test-key", remember);
      expect(getKey()).toBe("custom-test-key");
      saveSettings({ connection: { ...custom, baseUrl: "https://other.provider.com/v1" } });
      expect(getKey()).toBeNull();
      saveSettings({ connection: custom });
      expect(getKey()).toBe("custom-test-key");
      removeKey();
      expect(getKey()).toBeNull();
    }
  });
  it("keeps custom settings across reload and requires explicit tool capability", () => {
    saveSettings({ connection: custom, selectedModel: "provider-model" });
    expect(getSettings()).toMatchObject({ connection: custom, selectedModel: "provider-model" });
    expect(isModelToolCapable("openai/gpt-4o-mini", custom)).toBe(false);
    expect(isModelToolCapable("unknown-model", { ...custom, supportsTools: true })).toBe(true);
  });

  it("does not misattribute credentials if the atomic storage write fails", () => {
    saveKey("original-openrouter-key", false);
    saveSettings({ connection: custom, selectedModel: "model-id" });
    const store = window.sessionStorage;
    const originalSet = store.setItem.bind(store);
    store.setItem = () => { throw new Error("Storage full"); };
    expect(saveKey("custom-provider-key", false)).toBe(false);
    expect(getKey()).toBeNull();
    store.setItem = originalSet;
    saveSettings({ connection: { kind: "openrouter" } });
    expect(getKey()).toBe("original-openrouter-key");
  });
});
