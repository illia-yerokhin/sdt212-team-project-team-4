import { z } from "zod";
import { getSkill, SkillNameSchema } from "./catalog";
import type { ToolDefinition } from "../tools/registry";

export const loadSkillTool: ToolDefinition = {
  name: "load_skill",
  description: "Read application-bundled instructions for CV/vacancy comparison or interview preparation. Does not read a CV or vacancy. The user selects those inputs in the career skill controls.",
  parameters: z.object({ name: SkillNameSchema }).strict(),
  jsonSchema: { type: "object", properties: { name: { type: "string", enum: SkillNameSchema.options } }, required: ["name"], additionalProperties: false },
  risk: "read", runsOn: "server",
  execute: ({ name }) => {
    const skill = getSkill(name);
    return skill ? { name: skill.name, instructions: skill.body } : { error: "Unknown bundled skill." };
  },
};
