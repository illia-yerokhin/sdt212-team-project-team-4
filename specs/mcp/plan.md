# mcp: technical plan

> Status: implemented as planned (PRs #4 to #7). Results: [checklist.md](checklist.md).

## Choices

- Official MCP TypeScript SDK, with a stateless HTTP transport so it fits a Vercel function. The exact API is verified in the current docs.
- The demo server lives in the same repository at `/api/mcp`, so the slice needs no outside service and no secrets.
- The MCP client runs on the server, inside the `/api/chat` loop, and wraps each discovered tool as a registry entry with `runsOn: server` and `source: mcp`.
- Safe default: an MCP tool is `write` (approval) unless the configuration lists it as `read`.

## Components and files

```
app/api/mcp/route.ts       # the demo MCP server with list_interview_topics
src/lib/mcp/
  config.ts                # allowlist of servers and per-tool risk overrides
  client.ts                # connect, list tools, wrap them for the registry
tests/
  mcpClient.test.ts
```

## Data flow

On a chat request, `/api/chat` asks `client.ts` for the tools of the allowlisted servers and adds them to the tool definitions. When the model calls one, the client calls the MCP server and returns the result to the model. A `write` tool first needs approval (see open question in the spec).

## Agent task and tools

- Agent task: use a tool that is provided by an MCP server.
- Tools: `list_interview_topics` (read, MCP): returns interview topics for a role.

## Existing constraints

- Needs the registry and the loop from `agent`, which currently run tools in the browser.
- Serverless time limits apply to a connection made on every request.

## Risks and re-planning

- Open risk: connecting on every request adds latency. Cache the tool list.
- Assumption that would require re-planning: server-run tools can be added to the `agent` loop without changing the registry type. If not, `agent`'s registry is extended and its tests updated.
