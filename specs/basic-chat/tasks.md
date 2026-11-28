# basic-chat: tasks

> Status: re-planned. This first-draft feature was split into `chat-ui` (interface, stub responder) and `agent` (key, provider, tools), and every task below was delivered there. No work is tracked here.

### T1: Project skeleton

- Task: Create the Next.js + TypeScript project with Tailwind, security headers and the basic repository files.
- Serves: AC-11
- Owner: App
- After: none
- Files in scope: `package.json`, `tsconfig.json`, `app/layout.tsx`, `app/page.tsx` (placeholder), Tailwind config, `next.config` (security headers and CSP), `.gitignore`, `.env.example`, `README.md` (initial)
- Check: `npm install && npm run dev` opens an empty page; `.env.example` has no secrets and no LLM key; `.env*` is in `.gitignore`.
- Status: re-planned → `chat-ui` T1 (done).

### T2: Types, limits, errors, system prompt

- Task: Define the shared types, the length and history limits, the mapping from provider errors to user-facing error kinds, and the career assistant system prompt.
- Serves: AC-6, AC-7, AC-8, AC-14
- Owner: guardrails
- After: T1
- Files in scope: `src/lib/types.ts`, `src/lib/limits.ts`, `src/lib/errors.ts`, `src/lib/systemPrompt.ts`, `tests/limits.test.ts`, `tests/errors.test.ts`
- Check: `npm test` is green: too long text is rejected, history is trimmed to N, an oversized body is rejected; provider statuses 401/403, 402, 429, 5xx and a network failure map to distinct error kinds, and no mapped message contains the key. Reading `systemPrompt.ts` shows the career assistant role, the user's language, no invented facts about the user, honesty about not knowing and no promise about hiring.
- Status: re-planned → `chat-ui` T2 and `agent` T1, T2 (done).

### T3: Conversation storage layer

- Task: Implement list, get, save, delete and clearAll for conversations behind a storage interface.
- Serves: AC-3, AC-4
- Owner: RAG
- After: T1, T2
- Files in scope: `src/lib/storage.ts`, `tests/storage.test.ts`
- Check: `npm test` passes for list/get/save/delete/clearAll; data survives re-initialization; corrupted JSON in storage does not break the app.
- Status: re-planned → `chat-ui` T3 (done).

### T4: Key and settings storage

- Task: Implement the key store (session by default, localStorage only on request) and the settings store (selected model, remember flag).
- Serves: AC-13, AC-15
- Owner: RAG
- After: T1, T2
- Files in scope: `src/lib/keyStore.ts`, `src/lib/settings.ts`, `tests/keyStore.test.ts`
- Check: `npm test` passes: the key goes to sessionStorage by default and to localStorage only when "remember" is on; the key is kept apart from conversations; remove-key deletes it from both stores; the model choice persists; blocked or full storage does not crash the app.
- Status: re-planned → `agent` T3, T4 (done).

### T5: `/api/chat` and `/api/key-check` routes, provider

- Task: Build the two server routes and the OpenRouter provider that uses the per-request key.
- Serves: AC-1, AC-2, AC-5, AC-6, AC-7, AC-14
- Owner: MCP
- After: T1, T2
- Files in scope: `app/api/chat/route.ts`, `app/api/key-check/route.ts`, `src/lib/provider.ts`
- Check: a `curl` POST with history and a valid `Authorization` key returns a streamed answer; a missing key returns 401; too long text or an oversized body returns a clear 4xx error; an invalid key returns the "invalid key" kind, not a raw provider error; the key check route returns ok or a reason; the key appears nowhere in logs, responses, error text or the client bundle (`grep` over the build and server output).
- Status: re-planned → `agent` T5, T6 (done).

### T6: Conversations hook

- Task: Build the hook that holds conversation state and syncs it with storage.
- Serves: AC-3, AC-4
- Owner: App
- After: T3
- Files in scope: `src/hooks/useConversations.ts`
- Check: creating, switching and deleting a conversation update state and storage; after a page reload the state is restored.
- Status: re-planned → `chat-ui` T5 (done).

### T7: Key setup and settings UI

- Task: Build the first-run key gate, the settings dialog and the privacy notice.
- Serves: AC-9, AC-12, AC-13, AC-15
- Owner: App
- After: T4, T5
- Files in scope: `src/hooks/useApiKey.ts`, `src/components/ApiKeyGate.tsx`, `src/components/SettingsDialog.tsx`, `src/components/PrivacyNotice.tsx`
- Check: manual checklist. With no key the chat input is disabled and the prompt explains how to get an OpenRouter key; a wrong key is rejected with a clear message; a valid key unlocks the chat; the key is masked after saving and never shown again; "Remember on this device" is off by default; "Remove key" works; the model choice from the list or a custom ID persists; the privacy notice says that the key and messages pass through our server and are not stored, that usage is billed to the user's own account, and warns about pasting personal data.
- Status: re-planned → `agent` T7, T8 (done).

### T8: Chat UI

- Task: Build the chat window, message bubbles, conversation list and error banner, and assemble the page.
- Serves: AC-1, AC-2, AC-6, AC-10, AC-14
- Owner: App
- After: T5, T6, T7
- Files in scope: `src/components/ChatWindow.tsx`, `src/components/MessageBubble.tsx`, `src/components/ConversationList.tsx`, `src/components/ErrorBanner.tsx`, `app/page.tsx`
- Check: manual checklist. The answer streams; "Stop" works; Enter sends and Shift+Enter adds a new line; each error kind (invalid key, no credit, rate limit, provider down, offline) shows its own banner and "Retry" without losing text, and key-related errors link to settings; the layout is fine at 375 px width and on desktop; Markdown and code render correctly and raw HTML in answers is not executed.
- Status: re-planned → `chat-ui` T6 to T12 (done).

### T9: Full verification against criteria

- Task: Check every acceptance criterion and record the result; defects become separate tasks.
- Serves: AC-1 to AC-15
- Owner: guardrails (reviewer: App)
- After: T8
- Files in scope: `specs/app/basic-chat/checklist.md` (results only; no code changes)
- Check: each of AC-1 to AC-15 is marked passed or failed with brief evidence. Also checked: corrupted storage data, an invalid key, no credit and rate limit (simulate 402 and 429), long text, no network, the key absent from logs, network requests other than to `/api/*`, and the built client bundle.
- Status: re-planned → `chat-ui` T13 and `agent` T16 (done; checklists verified by Artem Ankudinov).

### T10: Documentation and deployment readiness

- Task: Write the README and deployment settings so a new person can run and deploy the app.
- Serves: AC-5, AC-11, AC-12
- Owner: App (reviewer: MCP)
- After: T8
- Files in scope: `README.md`, `.env.example`, `vercel.json` (if needed)
- Check: a new person runs the app locally using only the README, including how to get an OpenRouter key; the README states that no LLM key is configured on the server or in Vercel and that keys are never committed; the listed deployment settings contain no secrets.
- Status: re-planned → `agent` T17 (done).

## Layers

- Layer 1: T1.
- Layer 2: T2.
- Layer 3: T3, T4, T5.
- Layer 4: T6, T7.
- Layer 5: T8.
- Layer 6: T9, T10.
- Can run in parallel: T3, T4 and T5 (different files, all need only T1 and T2); T6 and T7 (different files; T6 needs T3, T7 needs T4 and T5); T9 and T10 (a review that changes no code, and documentation). While waiting for Layer 3, the App owner can lay out the components against placeholders.


## Working rules

- One branch per task: `feature/basic-chat-T<number>`, merged through a pull request with a reviewer.
- Work only in the files listed in your task's "Files in scope". If you need to touch someone else's file, agree on it in the team chat first.
- A task is done when its check passes, not when the code is written.
- Never paste a real API key into the repository, issues, pull requests or chat screenshots. Use a throwaway key for testing and revoke it afterwards.