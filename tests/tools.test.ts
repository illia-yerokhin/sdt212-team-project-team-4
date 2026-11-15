import { describe, it, expect, vi } from "vitest";
import { getCurrentDatetimeTool } from "../src/lib/tools/getCurrentDatetime";
import { renameConversationTool } from "../src/lib/tools/renameConversation";

describe("Demo Tools", () => {
  describe("get_current_datetime", () => {
    it("is marked as read and runs on client", () => {
      expect(getCurrentDatetimeTool.risk).toBe("read");
      expect(getCurrentDatetimeTool.runsOn).toBe("client");
    });

    it("uses a strict-compatible empty input schema", () => {
      expect(getCurrentDatetimeTool.jsonSchema).toEqual({
        type: "object",
        properties: {},
        required: [],
        additionalProperties: false,
      });
    });

    it("returns ISO date, formatted string, and timeZone", async () => {
      const res = await getCurrentDatetimeTool.execute({});
      expect(res.iso).toBeDefined();
      expect(new Date(res.iso).getTime()).not.toBeNaN();
      expect(res.timeZone).toBeDefined();
    });
  });

  describe("rename_conversation", () => {
    it("is marked as write and runs on client", () => {
      expect(renameConversationTool.risk).toBe("write");
      expect(renameConversationTool.runsOn).toBe("client");
    });

    it("uses a strict-compatible input schema", () => {
      expect(renameConversationTool.jsonSchema).toMatchObject({
        type: "object",
        required: ["title"],
        additionalProperties: false,
      });
    });

    it("rejects empty title and title over 80 characters", () => {
      const checkEmpty = renameConversationTool.parameters.safeParse({ title: "   " });
      expect(checkEmpty.success).toBe(false);

      const checkTooLong = renameConversationTool.parameters.safeParse({ title: "a".repeat(81) });
      expect(checkTooLong.success).toBe(false);

      const checkValid = renameConversationTool.parameters.safeParse({ title: "Valid Title" });
      expect(checkValid.success).toBe(true);
    });

    it("calls onRenameConversation callback with trimmed title", async () => {
      const callback = vi.fn();
      const res = await renameConversationTool.execute(
        { title: "Senior React Dev" },
        { onRenameConversation: callback }
      );
      expect(callback).toHaveBeenCalledWith("Senior React Dev");
      expect(res.success).toBe(true);
      expect(res.newTitle).toBe("Senior React Dev");
    });
  });
});
