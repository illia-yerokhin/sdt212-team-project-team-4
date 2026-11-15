import { z } from "zod";
import { ToolDefinition } from "./registry";

export interface DateTimeResult {
  iso: string;
  formatted: string;
  timeZone: string;
}

export const getCurrentDatetimeTool: ToolDefinition<Record<string, never>, DateTimeResult> = {
  name: "get_current_datetime",
  description: "Get the user's current date, time, and local time zone. Read-only.",
  parameters: z.object({}),
  jsonSchema: {
    type: "object",
    properties: {},
    required: [],
    additionalProperties: false,
  },
  risk: "read",
  runsOn: "client",
  execute: () => {
    const now = new Date();
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    return {
      iso: now.toISOString(),
      formatted: now.toLocaleString(),
      timeZone,
    };
  },
};
