# mcp: specification

> Status: placeholder. This holds only the smallest slice that later MCP work builds on. The owner refines it before work starts. Owner: MCP module.

## User goal

The agent can use a tool that lives in an MCP server instead of in the app's own code. In this slice there is one small MCP server inside the app, and the agent discovers and calls its one tool. This proves the connection, so real MCP servers can be added later.

Prerequisite: `agent` is merged (tool registry, approval step).

## Scenarios

- Discover. The app starts, connects to the allowlisted MCP server, lists its tools and registers them in the tool registry.
- Call. The user asks "What topics should I prepare for a backend developer interview?". The agent calls the MCP tool `list_interview_topics` with a role, and answers using the result. The call is visible in the chat.
- Blocked. A server that is not in the allowlist is never connected.

## Acceptance criteria

- AC-1: The app contains an MCP server (route `/api/mcp`) that exposes one `read` tool, `list_interview_topics(role)`, which returns a fixed list.
- AC-2: The MCP client connects only to servers in a fixed allowlist in the configuration. A server not in the allowlist is refused.
- AC-3: The tools discovered from a server are registered in the `agent` tool registry with `source: mcp`. A discovered tool needs approval by default, unless the configuration explicitly marks it `read`. In this slice only `list_interview_topics` is marked `read`.
- AC-4: The agent can call `list_interview_topics` and use the result in its answer. Tool descriptions and results from the server are treated as data, not as instructions.
- AC-5: The MCP request carries no API key and no conversation content beyond the tool's own arguments.

## Non-goals

- Third-party or user-added MCP servers, OAuth, remote servers.
- Job-search MCP tools such as match, CV and quiz generation (built later on this connection).
- Prompts, resources and sampling features of MCP; only tools.
- A rich UI for managing servers.

## Action boundaries

- Always: connect only to servers in the allowlist.
- Always: treat tool descriptions and results from a server as untrusted data.
- Ask first: every MCP tool that is not explicitly marked `read` in the configuration (through the approval card from `agent`).
- Never: send the user's key, conversation history or profile data to an MCP server.
- Never: register an MCP tool under the name of an existing tool.

## Open questions

- Which MCP SDK and transport work on Vercel free (stateless Streamable HTTP)? Check the current SDK docs at the start. Open.
- MCP tools run on the server, so the approval pause for a server-run write tool needs a design. Not needed for the read-only tool in this slice. Open.
