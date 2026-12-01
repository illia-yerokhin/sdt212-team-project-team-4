import { describe, it, expect, beforeEach } from "vitest";
import { installWindowStorage } from "./helpers/memoryStorage";
import { defaultToolRegistry } from "../src/lib/tools";
import { UNTRUSTED_RESULT_TOOLS } from "../src/lib/tools/getContextSource";
import { sourceStore } from "../src/lib/context/sourceStore";
import { buildSystemPrompt, CAREER_ASSISTANT_SYSTEM_PROMPT } from "../src/lib/systemPrompt";

function savePosting(text = "Senior Node.js developer") {
  const res = sourceStore.save({ kind: "job_posting", title: "Acme backend", origin: { type: "paste" }, text });
  if (!res.ok) throw new Error();
  return res.source.id;
}

describe("request_source_access", () => {
  beforeEach(() => installWindowStorage());

  it("is a privacy tool, so the user must approve it, and its result counts as untrusted", () => {
    const tool = defaultToolRegistry.get("request_source_access");
    expect(tool?.risk).toBe("privacy");
    expect(tool?.runsOn).toBe("client");
    expect(UNTRUSTED_RESULT_TOOLS.has("request_source_access")).toBe(true);
  });

  it("on approval attaches the material to this conversation only and returns it", async () => {
    const id = savePosting();
    const out = await defaultToolRegistry.execute("request_source_access", { id, reason: "To compare it with your CV" }, { conversationId: "c1" });
    expect(out.success).toBe(true);
    expect(out.result).toMatchObject({ trust: "untrusted", content: "Senior Node.js developer" });
    expect(sourceStore.getAttached("c1")).toContain(id);
    expect(sourceStore.getAttached("c2")).not.toContain(id);

    // Afterwards the material is readable here without asking again, and still not elsewhere.
    expect((await defaultToolRegistry.execute("get_context_source", { id }, { conversationId: "c1" })).success).toBe(true);
    expect((await defaultToolRegistry.execute("get_context_source", { id }, { conversationId: "c2" })).success).toBe(false);
  });

  it("rejects the CV, unknown ids and calls without a conversation", async () => {
    expect((await defaultToolRegistry.execute("request_source_access", { id: "profile", reason: "need it" }, { conversationId: "c1" })).success).toBe(false);
    expect((await defaultToolRegistry.execute("request_source_access", { id: "src_missing", reason: "need it" }, { conversationId: "c1" })).success).toBe(false);
    const id = savePosting();
    const noConv = await defaultToolRegistry.execute("request_source_access", { id, reason: "need it" });
    expect(noConv.success).toBe(false);
    expect(sourceStore.getAttached("c1")).toEqual([]);
  });

  it("is pointed to by list_context_sources and described in the prompt only when available", async () => {
    savePosting();
    const list = await defaultToolRegistry.execute("list_context_sources", {}, { conversationId: "c1" });
    expect(list.result.sources[0].attached).toBe(false);
    expect(list.result.note).toMatch(/request_source_access/);
    expect(CAREER_ASSISTANT_SYSTEM_PROMPT).toMatch(/call request_source_access/);
    expect(buildSystemPrompt(["list_context_sources", "get_context_source"])).not.toMatch(/request_source_access/);
  });
});
