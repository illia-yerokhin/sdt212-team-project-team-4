import { defaultToolRegistry } from "./registry";
import { getCurrentDatetimeTool } from "./getCurrentDatetime";
import { renameConversationTool } from "./renameConversation";
import { listContextSourcesTool } from "./listContextSources";
import { getContextSourceTool } from "./getContextSource";
import { createQuizTool } from "./createQuiz";
import { requestCvAccessTool } from "./requestCvAccess";

// Register default tools
defaultToolRegistry.register(getCurrentDatetimeTool);
defaultToolRegistry.register(renameConversationTool);
defaultToolRegistry.register(listContextSourcesTool);
defaultToolRegistry.register(getContextSourceTool);
defaultToolRegistry.register(createQuizTool);
defaultToolRegistry.register(requestCvAccessTool);

export {
  defaultToolRegistry,
  getCurrentDatetimeTool,
  renameConversationTool,
  listContextSourcesTool,
  getContextSourceTool,
  createQuizTool,
  requestCvAccessTool,
};
