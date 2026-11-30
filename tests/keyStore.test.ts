import { describe, it, expect, beforeEach } from "vitest";
import { saveKey, getKey, removeKey, isKeyRemembered, maskKey } from "../src/lib/keyStore";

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

describe("keyStore", () => {
  let mockSession: MockStorage;
  let mockLocal: MockStorage;

  beforeEach(() => {
    mockSession = new MockStorage();
    mockLocal = new MockStorage();
    (globalThis as any).window = {
      sessionStorage: mockSession,
      localStorage: mockLocal,
    };
  });

  it("stores key in sessionStorage by default when remember is false", () => {
    saveKey("sk-or-test-session-key", false);
    expect(JSON.parse(mockSession.getItem("job_search_assistant_connection_key_v2")!)).toEqual({ key: "sk-or-test-session-key", owner: "openrouter" });
    expect(mockLocal.getItem("job_search_assistant_connection_key_v2")).toBeNull();
    expect(getKey()).toBe("sk-or-test-session-key");
    expect(isKeyRemembered()).toBe(false);
  });

  it("stores key in localStorage only when remember is true", () => {
    saveKey("sk-or-test-local-key", true);
    expect(JSON.parse(mockLocal.getItem("job_search_assistant_connection_key_v2")!)).toEqual({ key: "sk-or-test-local-key", owner: "openrouter" });
    expect(mockSession.getItem("job_search_assistant_connection_key_v2")).toBeNull();
    expect(getKey()).toBe("sk-or-test-local-key");
    expect(isKeyRemembered()).toBe(true);
  });

  it("removes key from both session and local storage", () => {
    saveKey("sk-or-test-key", true);
    removeKey();
    expect(getKey()).toBeNull();
    expect(mockSession.getItem("job_search_assistant_connection_key_v2")).toBeNull();
    expect(mockLocal.getItem("job_search_assistant_connection_key_v2")).toBeNull();
    expect(isKeyRemembered()).toBe(false);
  });

  it("masks the key showing at most the last 4 characters", () => {
    expect(maskKey("sk-or-v1-abcdef1234")).toBe("sk-••••••••••••1234");
    expect(maskKey("1234")).toBe("••••");
    expect(maskKey("")).toBe("");
  });
});
