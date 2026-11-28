# agent: tasks

> Status: all tasks done (Illia Yerokhin, `5ea334b`). Verification recorded in `checklist.md` by Artem Ankudinov (`fdb14e8`).

Prerequisite: `chat-ui` is merged (its T1 to T12). Each task below changes one module, one route or one component.

### T1: Error kinds

- Task: Map provider failures to user-facing error kinds and short messages.
- Serves: AC-8
- Owner: guardrails
- After: none
- Files in scope: `src/lib/errors.ts`, `tests/errors.test.ts`
- Check: `npm test` is green: statuses 401/403, 402, 429, 5xx and a network failure map to five distinct kinds; each message names a likely cause and what to do; key-related kinds are flagged so the UI can link to settings; no message contains a string that was passed in as the key.
- Status: done. see `checklist.md` AC-8 (PASS); `npm test` green.

### T2: System prompt

- Task: Write the career assistant system prompt.
- Serves: AC-3
- Owner: guardrails
- After: none
- Files in scope: `src/lib/systemPrompt.ts`
- Check: reading the file shows each rule of AC-3: career assistant role, the user's language, no invented facts about the user or sources, honesty about not knowing, no promise about hiring, and pasted text and tool results treated as data, not instructions.
- Status: done. see `checklist.md` AC-3 (PASS); `npm test` green.

### T3: Key store

- Task: Implement the key store: session storage by default, localStorage only on request, and removal from both.
- Serves: AC-4, AC-6
- Owner: RAG
- After: none
- Files in scope: `src/lib/keyStore.ts`, `tests/keyStore.test.ts`
- Check: `npm test` passes: the key goes to sessionStorage by default and to localStorage only when "remember" is on; it is stored under a different key than conversations; remove deletes it from both stores; a masked form shows at most the last 4 characters; blocked or full storage does not throw.
- Status: done. see `checklist.md` AC-4, AC-6 (PASS); `npm test` green.

### T4: Settings store

- Task: Implement the settings store: selected model, short model list with a `tools` flag, and the remember flag.
- Serves: AC-7
- Owner: RAG
- After: none
- Files in scope: `src/lib/settings.ts`, `tests/settings.test.ts`
- Check: `npm test` passes: the model choice persists across re-initialization; a custom model ID is accepted and a custom ID has `tools` unknown; the remember flag defaults to off; corrupted stored settings fall back to defaults.
- Status: done. see `checklist.md` AC-7 (PASS); `npm test` green.

### T5: Provider and key-check route

- Task: Build the OpenRouter provider that uses the per-request key, and the `/api/key-check` route.
- Serves: AC-4, AC-5, AC-8
- Owner: MCP
- After: T1
- Files in scope: `src/lib/provider.ts`, `app/api/key-check/route.ts`
- Check: a `curl` POST with a valid key in the `Authorization` header returns ok; a missing key returns 401; an invalid key returns the "invalid key" kind, not a raw provider error; the key appears nowhere in the response, error text or server output. Use a throwaway key.
- Status: done. see `checklist.md` AC-4, AC-5, AC-8 (PASS); `npm test` green.

### T6: Chat route (streaming, no tools)

- Task: Build `/api/chat`: read the key from the header, check limits and body size, add the system prompt, call the model and stream the answer.
- Serves: AC-1, AC-2, AC-4, AC-8, AC-9
- Owner: MCP
- After: T1, T2, T5
- Files in scope: `app/api/chat/route.ts`, `src/lib/agentLimits.ts`
- Check: a `curl` POST with history and a valid key returns a streamed answer; a follow-up that refers to the previous answer is answered correctly; a missing key returns 401; a body over `MAX_BODY_BYTES` and a too long message return a clear 4xx; a provider 402 and 429 (simulated or real) return their own error kinds; `grep` over the server output and the response bodies finds no key.
- Status: done. see `checklist.md` AC-1, AC-2, AC-4, AC-8, AC-9 (PASS); `npm test` green.

### T7: Key gate

- Task: Build the key hook and the first-run key setup prompt that disables the chat until a key is saved.
- Serves: AC-5, AC-6
- Owner: App
- After: T3, T5
- Files in scope: `src/hooks/useApiKey.ts`, `src/components/ApiKeyGate.tsx`
- Check: manual checklist. With no key the input is disabled and the prompt explains how to get an OpenRouter key; a wrong key is rejected with a clear message; a key with an unexpected prefix shows a warning but can still be tested; a valid key unlocks the chat; "Remember on this device" is off by default; the saved key is masked.
- Status: done. see `checklist.md` AC-5, AC-6 (PASS); `npm test` green.

### T8: Settings dialog

- Task: Build the settings dialog: masked key, remember toggle, Remove key, model choice, and the billing statement.
- Serves: AC-6, AC-7
- Owner: App
- After: T3, T4, T7
- Files in scope: `src/components/SettingsDialog.tsx`
- Check: manual checklist. The key is masked and never shown again; Remove key works and the chat input is disabled afterwards; the model can be chosen from the list or typed, and it persists after a reload; free and tool-capable models are marked; a model without tool support shows the notice; the text says usage is billed to the user's own OpenRouter account.
- Status: done. see `checklist.md` AC-6, AC-7 (PASS); `npm test` green.

### T9: Agent responder and page wiring

- Task: Build `agentResponder` (it calls `/api/chat` and yields `text` events) and wire the gate, the settings button and the responder into the page.
- Serves: AC-1, AC-2, AC-8
- Owner: MCP
- After: T3, T4, T6, T7, T8
- Files in scope: `src/lib/agentResponder.ts`, `app/page.tsx` (replace the responder, mount the gate and the settings button; agree the edit with App)
- Check: manual. In the running app a message gets a streamed real answer and a follow-up works; each error kind (invalid key, no credit, rate limit, provider down, offline) shows its own banner with Retry and keeps the text; `ChatWindow.tsx` and the other `chat-ui` components are unchanged (`git diff`).
- Status: done. see `checklist.md` AC-1, AC-2, AC-8 (PASS); `npm test` green.

### T10: Tool registry

- Task: Define the `Tool` type and the registry: name, description, argument schema, `risk` (`read` or `write`), `runsOn`; lookup and argument validation.
- Serves: AC-10, AC-12
- Owner: guardrails
- After: none
- Files in scope: `src/lib/tools/registry.ts`, `tests/registry.test.ts`
- Check: `npm test` passes: a registered tool is found by name; an unknown name returns an error result, not an exception; arguments that fail the schema return an error result; a tool cannot be registered without a `risk`; there is no way to register a `write` tool as auto-run.
- Status: done. see `checklist.md` AC-10, AC-12 (PASS); `npm test` green.

### T11: Demo tools

- Task: Implement the two demo tools and register them.
- Serves: AC-10, AC-11, AC-12
- Owner: RAG
- After: T10
- Files in scope: `src/lib/tools/getCurrentDatetime.ts`, `src/lib/tools/renameConversation.ts`, `tests/tools.test.ts`
- Check: `npm test` passes: `get_current_datetime` returns an ISO date and the time zone and is marked `read`; `rename_conversation` rejects an empty title and a title over 80 characters, calls the rename callback with a valid title, and is marked `write`.
- Status: done. See `checklist.md` AC-10, AC-11, AC-12 (PASS). A pending approval left open and reloaded is shown as denied and nothing runs (`src/lib/staleApprovals.ts`, `tests/staleApprovals.test.ts`, branch `fix/guardrail-gaps`).

### T12: Tool loop in the chat route

- Task: Send the tool definitions to the model and allow several steps in one reply, up to `MAX_TOOL_STEPS`.
- Serves: AC-10
- Owner: MCP
- After: T6, T10
- Files in scope: `app/api/chat/route.ts`, `src/lib/agentLimits.ts`
- Check: a `curl` request that includes a tool definition gets a tool call back from a tool-capable model; a request with a tool result continues to a final answer; a model that keeps calling tools is stopped after `MAX_TOOL_STEPS`; a request without tools behaves as in T6.
- Status: done, with the step loop in the browser: `/api/chat` runs one model step per request (`maxSteps: 1`, `tests/chatRoute.test.ts`), and `agentResponder.ts` repeats requests with tool results up to `MAX_TOOL_STEPS`. See `checklist.md` AC-10 (PASS).

### T13: Tool call card

- Task: Build the card that shows a tool call and its result, and the Approve and Deny buttons for write tools.
- Serves: AC-11, AC-12
- Owner: App
- After: none
- Files in scope: `src/components/ToolCallCard.tsx`
- Check: manual, with placeholder data. A read call shows name, arguments and result; a write call in the pending state shows the exact arguments and two buttons, and calls the matching callback; after Approve or Deny the buttons are gone and the state is shown; the card is usable with the keyboard and has accessible names.
- Status: done. see `checklist.md` AC-11, AC-12 (PASS); `npm test` green.

### T14: Client tool execution and approval

- Task: Extend the responder events with tool-call and approval events, run tools from the registry in the browser, wait for approval on write tools, and show the cards in the chat.
- Serves: AC-10, AC-11, AC-12
- Owner: App
- After: T9, T11, T12, T13
- Files in scope: `src/lib/responder.ts`, `src/lib/agentResponder.ts`, `src/components/ChatWindow.tsx` (render tool events; agree the edit with the `chat-ui` owner)
- Check: manual checklist on a tool-capable model. "What is today's date?" shows a `get_current_datetime` card and an answer that uses it, without approval. "Give this conversation a better title" shows a pending approval card: before Approve the title is unchanged; Approve renames the conversation; Deny leaves it and the agent says so. An unknown tool name returns an error result and the chat does not crash. A pending approval left open and reloaded is shown as denied and nothing runs.
- Status: done. see `checklist.md` AC-10, AC-11, AC-12 (PASS); `npm test` green.

### T15: Privacy notice update

- Task: Extend the privacy notice for the AI provider.
- Serves: AC-13
- Owner: guardrails
- After: none
- Files in scope: `src/components/PrivacyNotice.tsx`
- Check: reading the component shows: message text and the key pass through our server to the LLM provider and the server does not store them; conversations stay only in this browser; do not use the app with your key on a shared computer; do not paste personal data you do not want sent to the model provider (phone, address, ID numbers, other people's data).
- Status: done. see `checklist.md` AC-13 (PASS); `npm test` green.

### T16: Verification against criteria

- Task: Check every acceptance criterion and record the result; defects become separate tasks.
- Serves: AC-1 to AC-14
- Owner: guardrails (reviewer: App)
- After: T8, T14, T15
- Files in scope: `specs/agent/checklist.md` (results only; no code changes)
- Check: each of AC-1 to AC-14 is marked passed or failed with brief evidence. Also checked: an invalid key, no credit and rate limit (simulate 402 and 429), long text, no network, the key absent from server logs, from responses and from the built client bundle, network requests other than to `/api/*`, a write tool never running without approval (including after reload), and the `chat-ui` checklist repeated with the real responder.
- Status: done. AC-1 to AC-14 recorded as PASS in `checklist.md` by Artem Ankudinov (`fdb14e8`).

### T17: Documentation and deployment readiness

- Task: Extend the README and deployment settings so a new person can get a key, run and deploy the app.
- Serves: AC-14
- Owner: RAG (reviewer: MCP)
- After: T14
- Files in scope: `README.md`, `.env.example`, `vercel.json` (if needed)
- Check: a new person runs the app locally using only the README, including how to get an OpenRouter key; the README states that no LLM key is configured on the server or in Vercel and that keys are never committed; the listed deployment settings contain no secrets.
- Status: done. README covers getting an OpenRouter key and running locally, and states that no LLM key is configured on the server or in Vercel; `.env.example` holds no secrets. The Vercel deployment itself is a Milestone 2 step.

## Layers

- Layer 1: T1, T2, T3, T4, T10, T13, T15.
- Layer 2: T5, T11.
- Layer 3: T6, T7.
- Layer 4: T8, T12.
- Layer 5: T9.
- Layer 6: T14.
- Layer 7: T16, T17.
- Can run in parallel: all of Layer 1 (separate files, no dependencies); T5 and T11 (provider/route versus a tool file); T6 and T7 (server route versus client gate); T8 and T12 (a dialog versus the route). T6 and T12 both edit `app/api/chat/route.ts` and `src/lib/agentLimits.ts`, so T12 starts only after T6 is merged. T9 and T14 both edit `src/lib/agentResponder.ts`, so T14 starts only after T9 is merged.

## Working rules

- One branch per task: `feature/agent-T<number>`, merged through a pull request with a reviewer.
- Work only in the files listed in your task's "Files in scope". If you need to touch someone else's file, agree on it in the team chat first.
- A task is done when its check passes, not when the code is written.
- Never paste a real API key into the repository, issues, pull requests or chat screenshots. Use a throwaway key for testing and revoke it afterwards.
