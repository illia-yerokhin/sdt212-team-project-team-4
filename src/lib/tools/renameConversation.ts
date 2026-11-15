import { z } from "zod";
import { ToolDefinition, ToolContext } from "./registry";

const RenameArgsSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Title cannot be empty")
    .max(80, "Title cannot exceed 80 characters"),
});

export type RenameArgs = z.infer<typeof RenameArgsSchema>;

export interface RenameResult {
  success: boolean;
  newTitle: string;
}

export const renameConversationTool: ToolDefinition<RenameArgs, RenameResult> = {
  name: "rename_conversation",
  description: "Sets or updates the title of the current conversation (max 80 chars). Modifies user data.",
  parameters: RenameArgsSchema,
  jsonSchema: {
    type: "object",
    properties: {
      title: {
        type: "string",
        description: "The new conversation title (max 80 chars)",
      },
    },
    required: ["title"],
    additionalProperties: false,
  },
  risk: "write",
  runsOn: "client",
  execute: (args: RenameArgs, context?: ToolContext) => {
    if (!context?.onRenameConversation) {
      throw new Error("Missing onRenameConversation callback in execution context.");
    }
    context.onRenameConversation(args.title);
    return {
      success: true,
      newTitle: args.title,
    };
  },
};
