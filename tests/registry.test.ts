import { describe, it, expect } from "vitest";
import { z } from "zod";
import { ToolRegistry } from "../src/lib/tools/registry";

describe("ToolRegistry", () => {
  it("registers and retrieves tools by name", () => {
    const registry = new ToolRegistry();
    registry.register({
      name: "test_tool",
      description: "A test tool",
      parameters: z.object({ value: z.string() }),
      jsonSchema: { type: "object", properties: { value: { type: "string" } } },
      risk: "read",
      runsOn: "client",
      execute: (args) => args.value,
    });

    const tool = registry.get("test_tool");
    expect(tool).toBeDefined();
    expect(tool?.name).toBe("test_tool");
    expect(registry.list().length).toBe(1);
  });

  it("fails registration if risk is missing or invalid", () => {
    const registry = new ToolRegistry();
    expect(() => {
      registry.register({
        name: "invalid_risk",
        description: "bad",
        parameters: z.object({}),
        jsonSchema: { type: "object" },
        risk: "invalid" as any,
        runsOn: "client",
        execute: () => null,
      });
    }).toThrow();
  });

  it("returns error result for unknown tool without throwing", async () => {
    const registry = new ToolRegistry();
    const result = await registry.execute("non_existent", {});
    expect(result.success).toBe(false);
    expect(result.error).toContain("not found");
  });

  it("validates arguments according to schema and returns error on invalid input", async () => {
    const registry = new ToolRegistry();
    registry.register({
      name: "schema_tool",
      description: "Checks schema",
      parameters: z.object({ count: z.number().min(1) }),
      jsonSchema: { type: "object", properties: { count: { type: "number" } } },
      risk: "read",
      runsOn: "client",
      execute: (args) => args.count * 2,
    });

    const bad = await registry.execute("schema_tool", { count: 0 });
    expect(bad.success).toBe(false);
    expect(bad.error).toBeDefined();

    const good = await registry.execute("schema_tool", { count: 5 });
    expect(good.success).toBe(true);
    expect(good.result).toBe(10);
  });
});
