import { describe, expect, it } from "vitest";
import { MAX_TITLE_CHARS, normalizeTitle } from "../src/lib/conversationTitle";
import { needsApproval } from "../src/lib/types";
import { ToolRegistry } from "../src/lib/tools/registry";
import { renameConversationTool } from "../src/lib/tools/renameConversation";
import { z } from "zod";

describe("conversation titles", () => {
  it("trims, collapses whitespace and caps the length", () => {
    expect(normalizeTitle("  Backend   offer\n review ")).toBe("Backend offer review");
    expect(normalizeTitle("x".repeat(200))).toHaveLength(MAX_TITLE_CHARS);
  });
  it("rejects a title that is empty after cleaning", () => {
    expect(normalizeTitle("   \n ")).toBeNull();
  });
  it("rename_conversation passes the cleaned title to the chat", async () => {
    let renamed = "";
    const result = await renameConversationTool.execute({ title: "  Java   interview " }, { onRenameConversation: (t) => { renamed = t; } });
    expect(renamed).toBe("Java interview");
    expect(result).toEqual({ success: true, newTitle: "Java interview" });
  });
});

describe("tool risk labels", () => {
  it("asks for approval for write and privacy tools only", () => {
    expect(needsApproval("read")).toBe(false);
    expect(needsApproval("write")).toBe(true);
    expect(needsApproval("privacy")).toBe(true);
  });
  it("the registry accepts privacy tools and rejects unknown labels", () => {
    const registry = new ToolRegistry();
    const base = { name: "t", description: "", parameters: z.object({}), jsonSchema: {}, runsOn: "client" as const, execute: () => null };
    expect(() => registry.register({ ...base, risk: "privacy" })).not.toThrow();
    expect(() => registry.register({ ...base, risk: "danger" as any })).toThrow("'read', 'write' or 'privacy'");
  });
});
