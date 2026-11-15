import { describe, it, expect, beforeEach } from "vitest";
import { getSettings, saveSettings, isModelToolCapable, DEFAULT_SETTINGS } from "../src/lib/settings";

class MockStorage implements Storage {
  private store: Record<string, string> = {};
  get length() {
    return Object.keys(this.store).length;
  }
  clear() {
    this.store = {};
  }
  getItem(key: string) {
    return this.store[key] || null;
  }
  key(index: number) {
    return Object.keys(this.store)[index] || null;
  }
  removeItem(key: string) {
    delete this.store[key];
  }
  setItem(key: string, value: string) {
    this.store[key] = String(value);
  }
}

describe("settings", () => {
  let mockLocal: MockStorage;

  beforeEach(() => {
    mockLocal = new MockStorage();
    (globalThis as any).window = {
      localStorage: mockLocal,
    };
  });

  it("returns default settings initially", () => {
    const s = getSettings();
    expect(s.selectedModel).toBe(DEFAULT_SETTINGS.selectedModel);
    expect(s.rememberKey).toBe(false);
  });

  it("persists model choice and rememberKey", () => {
    saveSettings({ selectedModel: "custom/my-model", rememberKey: true });
    const s = getSettings();
    expect(s.selectedModel).toBe("custom/my-model");
    expect(s.rememberKey).toBe(true);
  });

  it("falls back to defaults if storage is corrupted", () => {
    mockLocal.setItem("job_search_assistant_settings_v1", "{invalid-json");
    const s = getSettings();
    expect(s.selectedModel).toBe(DEFAULT_SETTINGS.selectedModel);
    expect(s.rememberKey).toBe(false);
  });

  it("checks tool capability correctly", () => {
    expect(isModelToolCapable("openai/gpt-4o-mini")).toBe(true);
    expect(isModelToolCapable("google/gemma-4-31b-it:free")).toBe(true);
    expect(isModelToolCapable("deepseek/deepseek-chat")).toBe(false);
    expect(isModelToolCapable("custom/unknown-model")).toBe(false);
  });
});
