import { describe, it, expect, beforeEach } from "vitest";
import { LocalStorageAdapter } from "../src/lib/storage";
import { Conversation } from "../src/lib/types";

class MockLocalStorage implements Storage {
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

describe("LocalStorageAdapter", () => {
  let mockStorage: MockLocalStorage;
  let adapter: LocalStorageAdapter;

  beforeEach(() => {
    mockStorage = new MockLocalStorage();
    (globalThis as any).window = { localStorage: mockStorage };
    adapter = new LocalStorageAdapter();
  });

  it("lists, gets, saves, deletes, and clears conversations", () => {
    const conv1: Conversation = {
      id: "c1",
      title: "First Conversation",
      createdAt: 1000,
      updatedAt: 1000,
      messages: [{ id: "m1", role: "user", content: "Hi", createdAt: 1000 }],
    };

    const conv2: Conversation = {
      id: "c2",
      title: "Second Conversation",
      createdAt: 2000,
      updatedAt: 2000,
      messages: [{ id: "m2", role: "user", content: "Hello", createdAt: 2000 }],
    };

    adapter.save(conv1);
    adapter.save(conv2);

    const list = adapter.list();
    expect(list.length).toBe(2);
    // conv2 has higher updatedAt, should be first
    expect(list[0].id).toBe("c2");
    expect(list[1].id).toBe("c1");

    expect(adapter.get("c1")?.title).toBe("First Conversation");
    expect(adapter.get("non-existent")).toBeNull();

    adapter.delete("c1");
    expect(adapter.list().length).toBe(1);
    expect(adapter.get("c1")).toBeNull();

    adapter.clearAll();
    expect(adapter.list().length).toBe(0);
  });

  it("handles corrupted JSON in storage without throwing", () => {
    mockStorage.setItem("job_search_assistant_conversations_v1", "{bad-json");
    expect(() => adapter.list()).not.toThrow();
    expect(adapter.list()).toEqual([]);
  });

  it("handles non-object JSON gracefully", () => {
    mockStorage.setItem("job_search_assistant_conversations_v1", JSON.stringify(["not", "an", "object"]));
    expect(adapter.list()).toEqual([]);
  });
});
