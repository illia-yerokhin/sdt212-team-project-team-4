# agent: technical plan

## Choices

- LLM connection: Vercel AI SDK with an OpenRouter provider (community provider or OpenAI-compatible base URL; verify in the current docs). It gives streaming and tool calling without writing the loop from scratch. Exact function names and the approval mechanism change between SDK versions, so they are checked at the start of the tasks that use them.
- Who owns the LLM key: each user (bring your own key). The team pays nothing and holds no secrets, and OpenRouter offers many models, including free ones, behind one key.
- Request path: browser, then our `/api/chat` route, then OpenRouter. The key is sent per request in the `Authorization` header and used only for that request. The route stays stateless and is the place where `mcp`, `rag` and `guardrail` hook in later.
- Key storage in the browser: sessionStorage by default; localStorage only if the user turns on "Remember on this device"; stored apart from conversations. The key is masked in the UI and never rendered back or logged.
- Key validation: a small `/api/key-check` route gives instant feedback on a wrong key before the first message. The exact check (minimal request or key-info call) is verified against the current OpenRouter API.
- Model selection: a short list plus a custom model ID, saved in settings. Each list entry has a `tools` flag; for a model without it the client sends no tools and shows a notice.
- Tool registry: one typed list of tools, each with a name, description, argument schema, a `risk` (`read`, `write` or `privacy`) and a `runsOn` (`client` or `server`). The registry is the single place that later features add to. Unknown tool names and invalid arguments are rejected there.
  - `read` runs at once; `write` changes the user's data (for example `rename_conversation`, `search_dou_vacancies`); `privacy` shares private data with the model (`request_cv_access`, `request_source_access`). `write` and `privacy` both wait for Approve, and the chat shows each label in its own colour.
- Where the demo tools run: both run in the browser (`runsOn: client`). `get_current_datetime` needs the user's own clock and time zone, and `rename_conversation` changes browser state. Tools that run on the server (MCP) come with `mcp`.
- Approval: a `write` tool has no server-side execution. The loop pauses on the client, an approval card shows the exact arguments, and the result (executed, or denied) goes back to the model. Approval is enforced in the client loop and by the registry (a `write` tool cannot be marked auto-run).
- Loop limit: `MAX_TOOL_STEPS` caps the number of tool calls in one reply.
- Server protection: request body size cap and length and history limits; the key never appears in logs or error text.
- Tests: Vitest for key store, settings, errors and the registry; a manual checklist for the UI and for the approval flow.

## Components and files

All paths are new unless marked "edit".

```
app/
  page.tsx                  # edit: pick agentResponder instead of stubResponder (one line), mount ApiKeyGate
  api/chat/route.ts         # POST: key from header, limits, system prompt, LLM call, streaming (T6); tool definitions and step cap (T12)
  api/key-check/route.ts    # POST: verify the key with the provider, return ok / reason
src/
  components/
    ApiKeyGate.tsx          # first-run setup prompt, disables chat until a key is saved
    SettingsDialog.tsx      # key (masked), remember toggle, remove key, model choice
    ToolCallCard.tsx        # shows a tool call, its result, and the Approve / Deny buttons for write tools
    PrivacyNotice.tsx       # edit: extended text (T15)
  lib/
    keyStore.ts             # save/get/remove key; session by default, local if remembered
    settings.ts             # selected model, model list with tools flag, remember flag
    errors.ts               # map provider status codes to user-facing error kinds
    systemPrompt.ts         # career assistant role
    provider.ts             # builds the OpenRouter model from the per-request key and model ID
    agentLimits.ts          # MAX_BODY_BYTES, MAX_TOOL_STEPS
    agentResponder.ts       # Responder that calls /api/chat; later also runs tools and waits for approval
    tools/
      registry.ts           # Tool type, register, lookup, validate arguments, risk rules
      getCurrentDatetime.ts # read tool
      renameConversation.ts # write tool
  hooks/
    useApiKey.ts            # key state, test and save, remove
tests/
  keyStore.test.ts
  settings.test.ts
  errors.test.ts
  registry.test.ts
  tools.test.ts
```

## Data flow

1. First run: `ApiKeyGate` finds no key in `keyStore`, shows the setup prompt and disables the input. The user pastes a key; `useApiKey` calls `/api/key-check`; on success `keyStore` saves it.
2. The user sends a message. `ChatWindow` calls `agentResponder` with the trimmed history. `agentResponder` posts the history, the model ID and the client-side tool definitions (name, description, schema) to `/api/chat`, with the key in the `Authorization` header.
3. `route.ts` rejects a missing key (401), re-checks limits and body size, adds the system prompt, builds the model with `provider.ts` and streams the answer. The key lives only in memory for the request.
4. If the model asks for a tool, the stream carries a tool call. `agentResponder` looks the tool up in the registry and validates the arguments. An unknown tool or bad arguments go back to the model as an error result.
5. A `read` tool runs at once. For a `write` tool the responder emits an approval event, `ToolCallCard` shows the arguments, and the loop waits. Approve runs the tool; Deny returns "denied by the user".
6. The tool result goes back to `/api/chat`, and the model continues. This repeats up to `MAX_TOOL_STEPS` times, then the answer ends.
7. When the reply finishes, `ChatWindow` saves the conversation through the existing storage layer.
8. On an error `errors.ts` maps the provider status to a kind (invalid key, no credit, rate limit, provider down, network). The route returns the kind and a short description without message content or the key, and `ErrorBanner` shows it with Retry and, for key problems, a link to settings.

```mermaid
sequenceDiagram
  participant U as User
  participant C as Chat UI (agentResponder)
  participant R as /api/chat
  participant L as OpenRouter
  participant T as Tool registry (browser)
  U->>C: message
  C->>R: history + model + tool schemas (key in header)
  R->>L: request
  L-->>R: text and/or tool call
  R-->>C: stream
  C->>T: lookup + validate
  alt read tool
    T-->>C: result
  else write tool
    C->>U: approval card (exact arguments)
    U-->>C: Approve or Deny
    C->>T: run if approved
  end
  C->>R: tool result
  R->>L: continue
  L-->>R: final text
  R-->>C: stream
  C-->>U: answer
```

## Agent task and tools

- Agent task: answer a job-search question (a vacancy requirement, a CV wording, interview preparation), taking the conversation into account, and use a registered tool when the question needs one.
- Tools:
  - `get_current_datetime` (read, runs in the browser): returns the user's current date, time and time zone. Runs without approval.
  - `rename_conversation` (write, runs in the browser): sets the title of the current conversation. Requires approval.
- These two tools exist to prove the loop, the registry and the approval step. They are small on purpose. The job-search tools are added to the same registry by `tools`, `rag`, `mcp` and `skills`.

## Existing constraints

- `chat-ui` defines the `Responder` interface, the storage interface and the limits. This feature extends the event union of `Responder` with tool-call and approval events, and replaces the stub in `app/page.tsx`. It does not change the other UI components, except `PrivacyNotice` (T15) and the places named in T14.
- The team has no LLM budget: all model usage is billed to each user's own account. Some OpenRouter models are free, but limits and availability may change.
- The app is unusable without a user-supplied key, so onboarding must be short and clear.
- Any script running on the page can read a stored key, so the page must stay free of third-party code.
- Vercel free serverless functions have an execution time limit, so streaming and long answers should be checked on the deployment.
- A tool loop needs a model that supports tool calling, and free models may do it badly.

## Risks and re-planning

- Open risk: free models may call tools unreliably or not at all, which would make the demo tools look broken. Test the two tools on the default models early (T11, T14) and mark in the list only the models that pass.
- Open risk: OpenRouter free-model availability, rate limits and provider behaviour can change. The app shows clear provider and rate-limit errors and lets the user choose another model.
- Open risk: the AI SDK's approval and client-tool features differ between versions. If it cannot pause a tool call cleanly, the pause is built in `agentResponder` (T14), which is the only place that changes.
- Open risk: pasted CV text goes to the model provider, because there is no automatic placeholder replacement yet. Mitigated by the notice (T15), by never logging content, and by sending only what the user submits. The placeholder step comes with `guardrail`.
- Assumption that would require re-planning: users are comfortable supplying their own OpenRouter key. If shared account access or centrally managed model access becomes a requirement, key handling needs a new design.
- Assumption that would require re-planning: passing the key through our server per request is acceptable for the course. If not, we switch to direct browser calls, which changes where tools, RAG and guardrails run.
- Assumption that would require re-planning: a `read` or `write` risk flag is enough to decide approval. If a tool needs finer rules (for example "ask only for the first call"), the registry type changes, and every feature that registers tools follows.
