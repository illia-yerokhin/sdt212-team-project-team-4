import { z } from "zod";
import { TOOL_RISKS, ToolRisk, ToolRunsOn } from "../types";

export interface ToolContext {
  conversationId?: string;
  onRenameConversation?: (newTitle: string) => void;
  [key: string]: any;
}

export interface ToolDefinition<TArgs = any, TResult = any> {
  name: string;
  description: string;
  parameters: z.ZodType<TArgs>;
  jsonSchema: Record<string, any>;
  risk: ToolRisk;
  runsOn: ToolRunsOn;
  execute: (args: TArgs, context?: ToolContext) => Promise<TResult> | TResult;
}

export interface ValidationOutcome {
  valid: boolean;
  data?: any;
  error?: string;
}

export class ToolRegistry {
  private tools: Map<string, ToolDefinition> = new Map();

  register(tool: ToolDefinition): void {
    if (!tool.name || typeof tool.name !== "string") {
      throw new Error("Tool must have a valid name string.");
    }
    if (!tool.risk || !TOOL_RISKS.includes(tool.risk)) {
      throw new Error("Tool must be explicitly marked as 'read', 'write' or 'privacy'.");
    }
    if (!tool.runsOn || (tool.runsOn !== "client" && tool.runsOn !== "server")) {
      throw new Error("Tool must specify 'runsOn' as 'client' or 'server'.");
    }
    this.tools.set(tool.name, tool);
  }

  get(name: string): ToolDefinition | undefined {
    return this.tools.get(name);
  }

  list(): ToolDefinition[] {
    return Array.from(this.tools.values());
  }

  validateArgs(name: string, rawArgs: unknown): ValidationOutcome {
    const tool = this.get(name);
    if (!tool) {
      return {
        valid: false,
        error: `Tool "${name}" is not registered.`,
      };
    }

    try {
      const parsed = tool.parameters.parse(rawArgs);
      return { valid: true, data: parsed };
    } catch (err: any) {
      return {
        valid: false,
        error: `Invalid arguments for tool "${name}": ${err?.message || "schema validation failed"}`,
      };
    }
  }

  async execute(name: string, rawArgs: unknown, context?: ToolContext): Promise<{ success: boolean; result?: any; error?: string }> {
    const tool = this.get(name);
    if (!tool) {
      return {
        success: false,
        error: `Tool "${name}" not found in registry.`,
      };
    }

    const validation = this.validateArgs(name, rawArgs);
    if (!validation.valid) {
      return {
        success: false,
        error: validation.error,
      };
    }

    try {
      const result = await tool.execute(validation.data, context);
      return { success: true, result };
    } catch (err: any) {
      return {
        success: false,
        error: `Execution error in "${name}": ${err?.message || "unknown error"}`,
      };
    }
  }
}

export const defaultToolRegistry = new ToolRegistry();
