import type { ToolRisk } from "../types";

interface McpServerConfig {
  tools: Readonly<Record<string, ToolRisk>>;
}

const MCP_SERVER_ALLOWLIST: Readonly<Record<string, McpServerConfig>> = {
  "job-search-assistant": {
    tools: {
      list_interview_topics: "read",
    },
  },
};

export function isMcpServerAllowed(serverId: string): boolean {
  return Object.prototype.hasOwnProperty.call(MCP_SERVER_ALLOWLIST, serverId);
}

export function isMcpToolAllowed(serverId: string, toolName: string): boolean {
  if (!isMcpServerAllowed(serverId)) {
    return false;
  }

  return Object.prototype.hasOwnProperty.call(
    MCP_SERVER_ALLOWLIST[serverId].tools,
    toolName,
  );
}

export function getMcpToolRisk(serverId: string, toolName: string): ToolRisk {
  if (!isMcpServerAllowed(serverId)) {
    return "write";
  }

  return MCP_SERVER_ALLOWLIST[serverId].tools[toolName] === "read"
    ? "read"
    : "write";
}
