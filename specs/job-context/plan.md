# job-context: technical plan

> Status: implemented as planned, except T9b (see [tasks.md](tasks.md)).

## Choices

- UI first. The panel, forms, chips, budget meter and source cards are built against fixtures before any store or tool exists, so the team agrees on what the user sees and controls. Stores and tools then plug into components that already work.
- One library store in localStorage, separate from conversations, behind the same small interface as `storage.ts` (list, get, save, delete, clearAll), plus per-conversation attachments (`conversationId -> sourceId[]`) kept inside the same store. `Conversation` in `types.ts` does not change.
- The profile is a virtual source with the fixed id `profile`, computed on demand by `redactProfile(profileStore.load().profile).textSummary`. Sharing is a flag in the library store, off by default.
- Attached sources go in a `contextSources` field of the `/api/chat` body, not into `messages`. The route validates the field (zod: id, title, kind, text) and its total size, and renders it as one delimited data message placed before the history. This keeps the server as the single enforcement point that `guardrail` hooks into, and keeps the 4 000-character message limit meaningful.
- Untrusted envelope: a single helper `wrapUntrusted(source, text)` produces the data block and the tool-result envelope, so every path labels content the same way. The delimiter is a random per-request tag the content cannot close early.
- Tool results stop being sent as `system` messages. `agentResponder` sends them as data messages built by the envelope helper (or as proper tool messages if the AI SDK version supports client tool results cleanly). This is an edit to an `agent` file and is agreed with its owner.
- Taint flag: `agentResponder` marks a reply as tainted once untrusted content entered it (attached block present, or a `get_context_source` / `fetch_job_posting` result). Write-tool approval events carry `tainted: true`, and `ToolCallCard` shows the warning. Approval is already mandatory for write tools; the flag only makes the risk visible.
- Read tools run in the browser (`runsOn: client`), because the library and the profile live there.
- `fetch_job_posting` runs on the server, because a browser cannot fetch other sites (CORS). It is built as an **MCP tool** on the in-app server from `mcp` (`app/api/mcp/route.ts`), following the reference on `feature/mcp-T3`: zod input schema, `annotations: { readOnlyHint: false }`, a text content result, and an entry `fetch_job_posting: "write"` in `src/lib/mcp/config.ts`. `mcp` T4 is merged: the tool is registered on `/api/mcp`, and users reach the same implementation through `/api/context/fetch-link` (the Fetch click is the approval, then a review step before saving). It stays off the chat allowlist until server-run write tools have an approval flow, because `/api/chat` refuses MCP tools with `write` risk.
- Tool definitions are written in the MCP shape (zod schema, short description, text-or-JSON result) even for client tools, so moving any of them to the MCP server later is mechanical.
- One `toolCards` map (`toolName -> React component`) lets `MessageBubble` render custom cards for this feature and for `quiz`, and falls back to `ToolCallCard`.

## Components and files

```
app/
  dev/page.tsx                       # fixture preview of new UI; returns notFound() in production (T1)
  api/chat/route.ts                  # edit: accept and validate contextSources, render the data block (T7)
  api/mcp/route.ts                   # edit (after mcp merge): register fetch_job_posting (T9)
src/
  components/context/
    ContextPanel.tsx                 # drawer: library list, share-CV toggle, add buttons (T1)
    AddSourceForms.tsx               # paste / upload / link forms with validation (T2)
    SourceViewer.tsx                 # plain-text view, attach/detach, delete with confirm (T1)
    AttachedChips.tsx                # chips + budget meter above the composer (T3)
    SourceToolCard.tsx               # card for list/get/fetch tool calls (T3)
    UntrustedBadge.tsx               # icon + "Untrusted" label (T1)
  components/toolCards.tsx           # toolName -> card component map (T3)
  components/MessageBubble.tsx       # edit: use toolCards map (T3; agree with chat-ui owner)
  components/ToolCallCard.tsx        # edit: tainted warning (T8)
  lib/context/
    schema.ts                        # ContextSource type, kinds, limits, zod schemas (T4)
    sourceStore.ts                   # library + attachments + share flag (T4)
    sanitize.ts                      # strip HTML/scripts/control chars, collapse whitespace (T5)
    untrusted.ts                     # wrapUntrusted(): data block and tool envelope (T5)
    allowlist.ts                     # job-site host allowlist, isAllowedJobUrl() (T5)
    profileSource.ts                 # redacted profile as a virtual source (T4)
  lib/tools/
    listContextSources.ts            # read tool (T6)
    getContextSource.ts              # read tool (T6)
  lib/agentResponder.ts              # edit: contextSources in body, envelope for tool results, taint flag (T7, T8)
  lib/responder.ts                   # edit: tainted flag on approval events (T8)
  fixtures/contextSources.ts         # fixture data for T1 to T3
skills/
  job-context/SKILL.md               # how to gather and cite context (T10; needs skills loader)
tests/
  sourceStore.test.ts
  sanitize.test.ts
  untrusted.test.ts
  contextTools.test.ts
  injection/                         # injection test set and checklist (T12)
```

## Data flow

```mermaid
sequenceDiagram
  participant U as User
  participant P as Context panel
  participant S as sourceStore (browser)
  participant A as agentResponder
  participant R as /api/chat
  participant L as Provider
  participant M as MCP server (fetch, later)
  U->>P: paste / upload / link / share CV
  P->>S: sanitize + validate + save
  U->>P: attach to conversation
  U->>A: message
  A->>S: attached sources (+ redacted profile if shared)
  A->>R: messages + contextSources (key in header)
  R->>R: validate size, render untrusted data block
  R->>L: system prompt + data block + history
  L-->>A: text or tool call
  alt list/get (read, browser)
    A->>S: read
    A-->>R: result in untrusted envelope, reply marked tainted
  else fetch_job_posting (write, server)
    A->>U: approval card (URL, tainted warning if any)
    U-->>A: Approve
    A->>M: fetch allowlisted URL
    M-->>A: plain text envelope
    A->>U: review, then save to library
  end
```

## Agent task and tools

- Agent task: answer with the user's real application material in view, cite which source it used, and never act on text inside a source.
- Tools:
  - `list_context_sources` (read, client): metadata of library sources and whether the profile is shared.
  - `get_context_source(id)` (read, client): one source's text in the untrusted envelope; `profile` gives the redacted CV.
  - `fetch_job_posting(url)` (write, server via MCP): fetch an allowlisted job page as plain text, after approval.
- Skill: `job-context` tells the agent when to list and read sources, to name the source it uses, and to ask the user to paste a posting when nothing fits.

## Existing constraints

- Resolved by `mcp` T4: `agentResponder` handles every tool call of a step.
- Tool results are currently sent back as `system` messages; T7 changes this.
- `MAX_BODY_BYTES` is 100 KB and the whole history plus tool results is re-sent at each tool step, so the context block and tool envelopes must stay within budget. T7 raises the limit only together with server-side checks.
- `MAX_HISTORY_MESSAGES` (20) counts messages, not characters; long tool envelopes in the history are not trimmed yet.
- MCP tools run in the chat loop since `mcp` T4 (server-executed, results streamed as `a:` parts and fed back as `tool` messages). Server-run write tools still have no approval design, so the agent cannot call `fetch_job_posting` yet (T9b).
- Vercel free functions have a time limit; a slow job site makes the fetch fail. The fetch has a short timeout and a size cap.
- No third-party scripts on the page: sanitising is done with a small own function, not a hosted library.

## Risks and re-planning

- Open risk: LinkedIn and several boards block anonymous server fetches or forbid scraping. The paste path is the primary path; the link path is a convenience that may cover only some hosts.
- Open risk: free models ignore the untrusted label and follow injected text. Mitigated by mandatory approval for write tools, the taint warning, and the injection test set (T12); measured, not assumed.
- Open risk: long sources push the request over the body limit or the model's context. Budget meter, per-source cap and server-side rejection; `rag` chunk retrieval later.
- Assumption that would require re-planning: plain text is enough for postings. If match or quiz needs structured fields (company, level, requirements), `schema.ts` gains an extraction step.
- Assumption that would require re-planning: a client-side library is acceptable. If sources must sync across devices, storage changes completely.

## Later: web research (plan only, not in this slice)

- Goal: on request, gather public information about the role or company (company careers page, public engineering blog, typical interview topics) to enrich a quiz or interview prep.
- Shape: an MCP tool `search_job_info(query)` (write: it sends a query to a third party) on the in-app MCP server, returning a few results (title, URL, snippet) from an allowlisted source list. Reading a result goes through `fetch_job_posting`-style fetching with the same allowlist and envelope.
- Unknowns: a free search API that permits this use (most free tiers are limited or forbid automated use), how to keep the source allowlist small and useful, and whether `rag`'s "allowlisted preparation sources" cover the same need. Decide with MCP and RAG before any implementation.
