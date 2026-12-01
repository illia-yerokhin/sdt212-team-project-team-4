import { describe, it, expect, beforeEach } from "vitest";
import { installWindowStorage } from "./helpers/memoryStorage";
import { defaultToolRegistry } from "../src/lib/tools";
import { UNTRUSTED_RESULT_TOOLS } from "../src/lib/tools/getContextSource";
import { sourceStore } from "../src/lib/context/sourceStore";
import { profileStore } from "../src/lib/cv/profileStore";
import { createDefaultProfile, createField } from "../src/lib/cv/defaults";
import { buildSystemPrompt } from "../src/lib/systemPrompt";

function saveProfile() {
  const p = createDefaultProfile();
  p.personalInfo.fullName = createField("Jane Secret", true);
  p.personalInfo.summary = createField("Backend engineer", false);
  profileStore.save(p);
}

describe("request_cv_access", () => {
  beforeEach(() => installWindowStorage());

  it("is a privacy tool, so the user must approve it, and its result counts as untrusted", () => {
    const tool = defaultToolRegistry.get("request_cv_access");
    expect(tool?.risk).toBe("privacy");
    expect(tool?.runsOn).toBe("client");
    expect(UNTRUSTED_RESULT_TOOLS.has("request_cv_access")).toBe(true);
  });

  it("on approval turns on sharing and returns only the redacted CV", async () => {
    saveProfile();
    expect(sourceStore.getShareProfile()).toBe(false);
    const out = await defaultToolRegistry.execute("request_cv_access", { reason: "To tailor the quiz to your CV" });
    expect(out.success).toBe(true);
    expect(sourceStore.getShareProfile()).toBe(true);
    expect(out.result).toMatchObject({ trust: "untrusted" });
    expect(out.result.content).toContain("Backend engineer");
    expect(out.result.content).not.toContain("Jane Secret");
  });

  it("explains how to create a CV when there is none, and does not turn on sharing", async () => {
    const out = await defaultToolRegistry.execute("request_cv_access", { reason: "Need the CV" });
    expect(out.success).toBe(false);
    expect(out.error).toMatch(/CV page/);
    expect(sourceStore.getShareProfile()).toBe(false);
  });

  it("is pointed to by list_context_sources and get_context_source when the CV is not shared", async () => {
    saveProfile();
    const list = await defaultToolRegistry.execute("list_context_sources", {}, { conversationId: "c1" });
    expect(list.result).toMatchObject({ profileShared: false, profileAvailable: true });
    expect(list.result.note).toMatch(/request_cv_access/);
    const get = await defaultToolRegistry.execute("get_context_source", { id: "profile" });
    expect(get.error).toMatch(/request_cv_access/);
  });

  it("is described in the system prompt only when the tool is available", () => {
    expect(buildSystemPrompt(["list_context_sources", "get_context_source", "request_cv_access"])).toMatch(/call request_cv_access/);
    expect(buildSystemPrompt(["list_context_sources", "get_context_source"])).not.toMatch(/request_cv_access/);
  });
});
