import { describe, it, expect, beforeEach } from "vitest";
import { installWindowStorage } from "./helpers/memoryStorage";
import { defaultToolRegistry } from "../src/lib/tools";
import { sourceStore } from "../src/lib/context/sourceStore";
import { MAX_SOURCE_CHARS } from "../src/lib/context/schema";
import { profileStore } from "../src/lib/cv/profileStore";
import { createDefaultProfile, createField } from "../src/lib/cv/defaults";

describe("context tools", () => {
  beforeEach(() => {
    installWindowStorage();
  });

  it("are registered as read tools that run in the browser", () => {
    for (const name of ["list_context_sources", "get_context_source"]) {
      const tool = defaultToolRegistry.get(name);
      expect(tool?.risk).toBe("read");
      expect(tool?.runsOn).toBe("client");
    }
  });

  it("list returns metadata without text and marks attachment", async () => {
    const res = sourceStore.save({ kind: "job_posting", title: "Post", origin: { type: "paste" }, text: "SECRET BODY" });
    if (!res.ok) throw new Error();
    sourceStore.setAttached("c1", res.source.id, true);
    const out = await defaultToolRegistry.execute("list_context_sources", {}, { conversationId: "c1" });
    expect(out.success).toBe(true);
    expect(JSON.stringify(out.result)).not.toContain("SECRET BODY");
    expect(out.result.sources[0]).toMatchObject({ id: res.source.id, attached: true, kind: "Job posting" });
  });

  it("get returns the untrusted envelope for a material attached to this conversation", async () => {
    const res = sourceStore.save({ kind: "note", title: "N", origin: { type: "paste" }, text: "hello" });
    if (!res.ok) throw new Error();
    sourceStore.setAttached("c1", res.source.id, true);
    const out = await defaultToolRegistry.execute("get_context_source", { id: res.source.id }, { conversationId: "c1" });
    expect(out.success).toBe(true);
    expect(out.result).toMatchObject({ trust: "untrusted", truncated: false, content: "hello" });
  });

  it("get refuses saved materials that are not attached to this conversation", async () => {
    const res = sourceStore.save({ kind: "job_posting", title: "Other posting", origin: { type: "paste" }, text: "PRIVATE BODY" });
    if (!res.ok) throw new Error();
    const notAttached = await defaultToolRegistry.execute("get_context_source", { id: res.source.id }, { conversationId: "c1" });
    expect(notAttached.success).toBe(false);
    expect(notAttached.error).toMatch(/request_source_access/);
    expect(JSON.stringify(notAttached)).not.toContain("PRIVATE BODY");

    sourceStore.setAttached("c2", res.source.id, true);
    const otherConversation = await defaultToolRegistry.execute("get_context_source", { id: res.source.id }, { conversationId: "c1" });
    expect(otherConversation.success).toBe(false);
    const noConversation = await defaultToolRegistry.execute("get_context_source", { id: res.source.id });
    expect(noConversation.success).toBe(false);
  });

  it("get errors for unknown or path-like ids", async () => {
    expect((await defaultToolRegistry.execute("get_context_source", { id: "src_nope" })).success).toBe(false);
    expect((await defaultToolRegistry.execute("get_context_source", { id: "../x" })).success).toBe(false);
    expect((await defaultToolRegistry.execute("get_context_source", {})).success).toBe(false);
  });

  it("returns the redacted profile only when shared", async () => {
    const p = createDefaultProfile();
    p.personalInfo.fullName = createField("Jane Secret", true);
    p.personalInfo.summary = createField("Backend engineer", false);
    profileStore.save(p);

    const denied = await defaultToolRegistry.execute("get_context_source", { id: "profile" });
    expect(denied.success).toBe(false);
    expect(denied.error).toMatch(/not shared/);

    sourceStore.setShareProfile(true);
    const ok = await defaultToolRegistry.execute("get_context_source", { id: "profile" });
    expect(ok.success).toBe(true);
    expect(ok.result.content).toContain("Backend engineer");
    expect(ok.result.content).not.toContain("Jane Secret");
  });

  it("truncates long sources within the cap", async () => {
    const res = sourceStore.save({ kind: "note", title: "N", origin: { type: "paste" }, text: "y".repeat(MAX_SOURCE_CHARS) });
    if (!res.ok) throw new Error();
    sourceStore.setAttached("c1", res.source.id, true);
    const out = await defaultToolRegistry.execute("get_context_source", { id: res.source.id }, { conversationId: "c1" });
    expect(out.result.content.length).toBe(MAX_SOURCE_CHARS);
  });
});
