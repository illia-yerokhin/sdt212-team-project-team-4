import { describe, it, expect, beforeEach, vi } from "vitest";
import { ProfileStore, CV_STORAGE_KEY } from "../../src/lib/cv/profileStore";
import { createDefaultProfile } from "../../src/lib/cv/defaults";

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

describe("ProfileStore", () => {
  let mockStorage: MockLocalStorage;
  let store: ProfileStore;

  beforeEach(() => {
    mockStorage = new MockLocalStorage();
    (globalThis as any).window = { localStorage: mockStorage };
    store = new ProfileStore();
  });

  it("saves and loads the profile, returning identical data", () => {
    const profile = createDefaultProfile();
    profile.personalInfo.fullName.value = "Alice Johnson";

    const saved = store.save(profile);
    expect(saved).toBe(true);

    const loaded = store.load();
    expect(loaded.isCorrupted).toBe(false);
    expect(loaded.profile?.personalInfo.fullName.value).toBe("Alice Johnson");
  });

  it("deletes the profile completely from storage", () => {
    const profile = createDefaultProfile();
    store.save(profile);

    const deleted = store.delete();
    expect(deleted).toBe(true);

    const loaded = store.load();
    expect(loaded.profile).toBeNull();
    expect(loaded.isCorrupted).toBe(false);
  });

  it("returns isCorrupted: true when JSON is corrupted without throwing", () => {
    mockStorage.setItem(CV_STORAGE_KEY, "{corrupted-json...");
    const loaded = store.load();
    expect(loaded.profile).toBeNull();
    expect(loaded.isCorrupted).toBe(true);
  });

  it("returns isCorrupted: true when structure is malformed", () => {
    mockStorage.setItem(CV_STORAGE_KEY, JSON.stringify({ notAProfile: true }));
    const loaded = store.load();
    expect(loaded.profile).toBeNull();
    expect(loaded.isCorrupted).toBe(true);
  });

  it("never invokes fetch (makes zero network requests)", () => {
    const fetchSpy = vi.fn();
    (globalThis as any).fetch = fetchSpy;

    const profile = createDefaultProfile();
    store.save(profile);
    store.load();
    store.delete();

    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
