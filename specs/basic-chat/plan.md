# basic-chat: technical plan

> Status: re-planned. This first draft was split into `chat-ui` and `agent`; see [tasks.md](tasks.md).

## Choices

- Framework: Next.js + TypeScript. Client and server routes live in one repository, with native deployment on Vercel free.
- LLM connection: Vercel AI SDK with an OpenRouter provider (community provider or OpenAI-compatible base URL; verify in the current docs). It gives ready-made streaming and the `useChat` hook, and tool calling for `mcp-tools` can be added without a rewrite.
- Who owns the LLM key: each user (bring your own key), OpenRouter recommended. The team pays nothing and holds no secrets, and OpenRouter offers many models, including free ones, behind one key.
- Request path: browser, then our `/api/chat` route, then OpenRouter. The key is sent per request in the `Authorization` header and used only for that request. This keeps a server place for MCP, RAG and guardrails, and the route stays stateless.
- Key storage in browser: sessionStorage by default; localStorage only if the user chooses "Remember on this device"; stored apart from conversations.
- Key validation: a small `/api/key-check` route gives instant feedback on a wrong key before the first message. The exact check (minimal request or key-info call) is verified against the current OpenRouter API.
- Model selection: a short list plus a custom model ID field, saved in settings. Users can choose free models or their own, and later features can flag models that support tool calling.
- Conversation storage: localStorage behind a thin `storage` layer (interface separate from implementation). No database is needed, data stays in the browser, and IndexedDB can be swapped in later without UI changes.
- UI: React + Tailwind CSS, and `react-markdown` without raw HTML for answers. This gives a fast responsive layout and no script injection through model output.
- Protecting the key in the browser: no third-party scripts, strict CSP headers, key masked in the UI and never rendered back or logged.
- Server protection: request body size cap, length and history limits; the key never appears in logs or error text.
- Tests: Vitest for storage, key store, limits and error mapping; a manual checklist for the UI.


## Components and files

```
app/
  layout.tsx              # page shell, fonts, metadata, CSP headers via next.config
  page.tsx                # home: sidebar + chat window (or key setup when no key)
  api/chat/route.ts       # POST: read key from header, validate, system prompt, LLM call, streaming
  api/key-check/route.ts  # POST: verify the key with the provider, return ok / reason
src/
  components/
    ChatWindow.tsx        # message list, input box, Send/Stop buttons
    MessageBubble.tsx     # a single message with Markdown
    ConversationList.tsx  # sidebar list, new/delete
    ApiKeyGate.tsx        # first-run setup prompt, disables chat until a key is saved (AC-12)
    SettingsDialog.tsx    # key (masked), remember toggle, remove key, model choice, clear data (AC-13, AC-15)
    PrivacyNotice.tsx     # privacy notice (AC-9)
    ErrorBanner.tsx       # error + Retry, distinct key/credit/rate-limit messages (AC-6, AC-14)
  lib/
    storage.ts            # interface and localStorage implementation: list/get/save/delete/clearAll
    keyStore.ts           # save/get/remove key; sessionStorage by default, localStorage if remembered
    settings.ts           # selected model, model list, remember flag
    types.ts              # Conversation, Message, Settings
    limits.ts             # MAX_MESSAGE_CHARS, MAX_HISTORY_MESSAGES, MAX_BODY_BYTES
    errors.ts             # map provider status codes to user-facing error kinds (AC-14)
    provider.ts           # builds the OpenRouter model from the per-request key and model ID
    systemPrompt.ts       # career assistant role (AC-8)
  hooks/
    useConversations.ts   # conversation state + sync with storage
    useApiKey.ts          # key state, test and save, remove
tests/
  storage.test.ts
  keyStore.test.ts
  limits.test.ts
  errors.test.ts
.env.example              # non-secret settings only (for example the default model); no LLM key
README.md                 # running locally and getting an OpenRouter key (AC-11)
```

## Data flow

1. First run: `ApiKeyGate` finds no key in `keyStore`, shows the setup prompt and disables the input. The user pastes a key; `useApiKey` calls `/api/key-check`; on success the key is saved by `keyStore` (session by default, local if chosen).
2. The user types text in `ChatWindow`. The client checks the length (`limits.ts`).
3. `useChat` sends a POST to `/api/chat` with the history of the current conversation (trimmed to the last N messages) and the chosen model ID in the body, and the key in the `Authorization` header.
4. `route.ts` rejects a missing key with 401, re-checks the limits and body size, adds the system prompt, builds the model with `provider.ts` using the key from the header, calls OpenRouter through the AI SDK and streams the answer back. The key lives only in memory for the duration of the request.
5. The client shows the answer as it arrives. When it finishes (or is stopped), the conversation is saved through `storage.ts`.
6. On startup `useConversations` reads the list from `storage.ts`, so conversations survive a reload. The key is read from `keyStore` (present only if still in the session or remembered).
7. On an error, `errors.ts` maps the provider status to a kind (invalid key, no credit, rate limit, provider down, network). `route.ts` returns that kind and a short description without message content or the key, and `ErrorBanner` shows a clear text, a retry button and, for key problems, a link to settings.

## Agent task and tools

- Agent task: answer a job-search question (a vacancy requirement, a CV wording, interview preparation), taking the conversation history into account.
- Tools: none in this feature. The agent only generates text.
- Room for extension: `route.ts` is built so a `tools` list can be added without changing the client (for `mcp-tools`), and input and output checks are separate functions (for `guardrail`). History trimming lives in one client function (`limits.ts`), so a step that replaces sensitive values with placeholders before sending, and restores them in the browser after the answer, can be added later. Tool calling depends on the chosen model supporting it, so the model list should mark which models do.

## Existing constraints

- The team has no LLM budget: all model usage is billed to each user's own account. Some OpenRouter models are free, but limits and availability may change.
- The app is unusable without a user-supplied key, so onboarding (getting an OpenRouter key) must be short and clear.
- Any script running on the page can read a stored key, so the page must stay free of third-party code.
- No server database: conversations exist only in a specific browser on a specific device.
- Users may paste CV text into the chat, so the privacy notice must cover personal data from the first version.
- Vercel free serverless functions have an execution time limit, so streaming and long answers should be checked on the deployment.

## Risks and re-planning

- Open risk: OpenRouter free-model availability, rate limits and provider behavior can change, leaving users with fewer usable models or interruptions. The app should show clear provider and rate-limit errors and allow users to choose another model.
- Open risk: free models may call tools unreliably, which would block `mcp-tools`. Test tool calling on the default models early.
- Open risk: pasted CV text goes to the model provider, because this feature has no automatic placeholder replacement. Mitigated by the notice, by never logging content, and by sending only what the user submits. The placeholder step comes with `guardrail` and `rag-materials`.
- Assumption that would require re-planning: users are comfortable supplying their own OpenRouter key and keeping conversations only in the current browser and device. If shared account access, cross-device sync or centrally managed model access becomes a requirement, key handling and conversation storage need a new design.
- Assumption that would require re-planning: passing the key through our server per request is acceptable for the course. If not, we switch to direct browser calls, which changes where tools, RAG and guardrails run.
- Assumption that would require re-planning: localStorage is big enough. Profile and vacancy data from later features may exceed a few MB, in which case we move to IndexedDB.