import { defaultToolRegistry } from "./registry";
import { getCurrentDatetimeTool } from "./getCurrentDatetime";
import { renameConversationTool } from "./renameConversation";

// Register default tools
defaultToolRegistry.register(getCurrentDatetimeTool);
defaultToolRegistry.register(renameConversationTool);

export { defaultToolRegistry, getCurrentDatetimeTool, renameConversationTool };
