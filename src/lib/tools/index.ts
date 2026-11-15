import { defaultToolRegistry } from "./registry";
import { getCurrentDatetimeTool } from "./getCurrentDatetime";
import { renameConversationTool } from "./renameConversation";
import { listContextSourcesTool } from "./listContextSources";
import { getContextSourceTool } from "./getContextSource";
import { createQuizTool } from "./createQuiz";
import { requestCvAccessTool } from "./requestCvAccess";
import { requestSourceAccessTool } from "./requestSourceAccess";
import { searchDouTool, searchVacancyMaterialsTool } from "./vacancies";

// Register default tools
defaultToolRegistry.register(getCurrentDatetimeTool);
defaultToolRegistry.register(renameConversationTool);
defaultToolRegistry.register(listContextSourcesTool);
defaultToolRegistry.register(getContextSourceTool);
defaultToolRegistry.register(createQuizTool);
defaultToolRegistry.register(requestCvAccessTool);
defaultToolRegistry.register(requestSourceAccessTool);
defaultToolRegistry.register(searchDouTool);
defaultToolRegistry.register(searchVacancyMaterialsTool);

export {
  defaultToolRegistry,
  getCurrentDatetimeTool,
  renameConversationTool,
  listContextSourcesTool,
  getContextSourceTool,
  createQuizTool,
  requestCvAccessTool,
  requestSourceAccessTool,
  searchDouTool,
  searchVacancyMaterialsTool,
};
