import { describe, it, expect, beforeEach } from "vitest";
import { SourceStore, CONTEXT_STORAGE_KEY } from "../src/lib/context/sourceStore";
import { buildProfileSource } from "../src/lib/context/profileSource";
import { buildAttachedBlock, getAvailableSource, listSourceMeta } from "../src/lib/context/resolve";
import { MAX_LIBRARY_SOURCES, MAX_SOURCE_CHARS, PROFILE_SOURCE_ID } from "../src/lib/context/schema";
import { createDefaultProfile, createDefaultEntry, createField, createSection } from "../src/lib/cv/defaults";
import { MemoryStorage } from "./helpers/memoryStorage";

const posting = { kind: "job_posting" as const, title: "Backend dev", origin: { type: "paste" as const }, text: "We need Node.js" };

describe("SourceStore", () => {
  let storage: MemoryStorage;
  let store: SourceStore;

  beforeEach(() => {
    storage = new MemoryStorage();
    store = new SourceStore(() => storage);
  });

  it("saves, lists and survives re-initialization", () => {
    const res = store.save(posting);
    expect(res.ok).toBe(true);
    const again = new SourceStore(() => storage);
    expect(again.list()).toHaveLength(1);
    expect(again.list()[0].title).toBe("Backend dev");
  });

  it("rejects empty text, empty title and text over the limit", () => {
    expect(store.save({ ...posting, text: "" }).ok).toBe(false);
    expect(store.save({ ...posting, title: "  " }).ok).toBe(false);
    expect(store.save({ ...posting, text: "x".repeat(MAX_SOURCE_CHARS + 1) }).ok).toBe(false);
  });

  it("caps the library size", () => {
    for (let i = 0; i < MAX_LIBRARY_SOURCES; i++) expect(store.save(posting).ok).toBe(true);
    expect(store.save(posting).ok).toBe(false);
  });

  it("attaches, detaches and drops attachments on delete", () => {
    const res = store.save(posting);
    if (!res.ok) throw new Error("save failed");
    store.setAttached("c1", res.source.id, true);
    expect(store.getAttached("c1")).toEqual([res.source.id]);
    store.setAttached("c1", res.source.id, false);
    expect(store.getAttached("c1")).toEqual([]);
    store.setAttached("c1", res.source.id, true);
    store.delete(res.source.id);
    expect(store.getAttached("c1")).toEqual([]);
    expect(store.list()).toHaveLength(0);
  });

  it("ignores attaching unknown ids", () => {
    store.setAttached("c1", "src_missing", true);
    expect(store.getAttached("c1")).toEqual([]);
  });

  it("gives an empty library for corrupted JSON", () => {
    storage.setItem(CONTEXT_STORAGE_KEY, "{not json");
    expect(store.list()).toEqual([]);
    storage.setItem(CONTEXT_STORAGE_KEY, JSON.stringify({ sources: [{ id: "bad" }], attachments: 5 }));
    expect(store.list()).toEqual([]);
  });

  it("clearAll empties library, attachments and share flag", () => {
    const res = store.save(posting);
    if (!res.ok) throw new Error();
    store.setAttached("c1", res.source.id, true);
    store.setShareProfile(true);
    store.clearAll();
    expect(store.list()).toEqual([]);
    expect(store.getAttached("c1")).toEqual([]);
    expect(store.getShareProfile()).toBe(false);
  });

  it("turning sharing off detaches the profile", () => {
    store.setShareProfile(true);
    store.setAttached("c1", PROFILE_SOURCE_ID, true);
    store.setShareProfile(false);
    expect(store.getAttached("c1")).toEqual([]);
  });

  it("notifies subscribers on change", () => {
    let calls = 0;
    const unsubscribe = store.subscribe(() => calls++);
    store.save(posting);
    unsubscribe();
    store.save(posting);
    expect(calls).toBe(1);
  });
});

describe("profile source", () => {
  function makeProfile() {
    const p = createDefaultProfile();
    p.personalInfo.fullName = createField("Jane Secret", true);
    p.personalInfo.phone = createField("+380 99 000 0000", true);
    const sec = createSection("work_experience");
    const e = createDefaultEntry();
    e.title = createField("Engineer", false);
    e.organization = createField("HiddenCorp", true);
    sec.entries = [e];
    p.sections = [sec];
    return p;
  }

  it("contains placeholders, not private values", () => {
    const src = buildProfileSource(makeProfile());
    expect(src).not.toBeNull();
    expect(src!.id).toBe(PROFILE_SOURCE_ID);
    expect(src!.text).not.toContain("Jane Secret");
    expect(src!.text).not.toContain("+380");
    expect(src!.text).not.toContain("HiddenCorp");
    expect(src!.text).toContain("{full_name}");
    expect(src!.text).toContain("Engineer");
  });

  it("returns null with no profile", () => {
    expect(buildProfileSource(null)).toBeNull();
  });

  it("is available only when sharing is on", () => {
    const storage = new MemoryStorage();
    const store = new SourceStore(() => storage);
    const deps = { store, loadProfile: () => buildProfileSource(makeProfile()) };
    expect(getAvailableSource(PROFILE_SOURCE_ID, deps)).toBeNull();
    expect(listSourceMeta("c1", deps).some((m) => m.id === PROFILE_SOURCE_ID)).toBe(false);
    store.setShareProfile(true);
    expect(getAvailableSource(PROFILE_SOURCE_ID, deps)?.kind).toBe("profile");
    store.setAttached("c1", PROFILE_SOURCE_ID, true);
    const block = buildAttachedBlock("c1", deps);
    expect(block.items).toHaveLength(1);
    expect(block.items[0].text).not.toContain("Jane Secret");
  });
});
