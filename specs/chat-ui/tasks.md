# chat-ui: tasks

> Status: all tasks done (Illia Yerokhin, `5ea334b`). Verification recorded in `checklist.md` by Artem Ankudinov (`fdb14e8`).

Each task changes one component or one module, so it can be reviewed on its own.

### T1: Project skeleton

- Task: Create the Next.js + TypeScript project with Tailwind, security headers and the basic repository files.
- Serves: AC-13
- Owner: App
- After: none
- Files in scope: `package.json`, `tsconfig.json`, `app/layout.tsx`, `app/page.tsx` (placeholder), Tailwind config, `next.config` (security headers and CSP), `.gitignore`, `.env.example`
- Check: `npm install && npm run dev` opens an empty page; the response headers include the CSP; `.env.example` has no secrets; `.env*` (except `.env.example`) is in `.gitignore`.
- Status: done. see `checklist.md` AC-13 (PASS); `npm test` green.

### T2: Types and limits

- Task: Define the shared types and the length and history limits.
- Serves: AC-2, AC-8
- Owner: guardrails
- After: T1
- Files in scope: `src/lib/types.ts`, `src/lib/limits.ts`, `tests/limits.test.ts`
- Check: `npm test` is green: a message over `MAX_MESSAGE_CHARS` is reported as too long, an empty or whitespace message is reported as empty, and `trimHistory` keeps only the last `MAX_HISTORY_MESSAGES` in order.
- Status: done. see `checklist.md` AC-2, AC-8 (PASS); `npm test` green.

### T3: Conversation storage

- Task: Implement list, get, save, delete and clearAll for conversations behind a storage interface.
- Serves: AC-5, AC-7
- Owner: RAG
- After: T1, T2
- Files in scope: `src/lib/storage.ts`, `tests/storage.test.ts`
- Check: `npm test` passes for list/get/save/delete/clearAll; data survives re-initialization; corrupted JSON and blocked or full storage do not throw (the list is empty instead).
- Status: done. see `checklist.md` AC-5, AC-7 (PASS); `npm test` green.

### T4: Responder interface and stub

- Task: Define the `Responder` type and the stub responder that streams a demo reply.
- Serves: AC-1, AC-2, AC-3, AC-9, AC-14
- Owner: MCP
- After: T1, T2
- Files in scope: `src/lib/responder.ts`, `src/lib/stubResponder.ts`, `tests/stubResponder.test.ts`
- Check: `npm test` passes: the stub yields several `text` events, its text states the number of history messages it received, it stops when the abort signal fires, and it throws for a message containing `/fail`.
- Status: done. see `checklist.md` AC-1, AC-2, AC-3, AC-9, AC-14 (PASS); `npm test` green.

### T5: Conversations hook

- Task: Build the hook that holds conversation state (create, switch, rename from the first message, delete, clear all) and syncs it with storage.
- Serves: AC-5, AC-6, AC-7
- Owner: RAG
- After: T3
- Files in scope: `src/hooks/useConversations.ts`
- Check: creating, switching and deleting a conversation update state and storage; the title is taken from the first message; after a page reload the state is restored (observe in the browser, or with a hook test if added).
- Status: done. see `checklist.md` AC-5, AC-6, AC-7 (PASS); `npm test` green.

### T6: Message bubble

- Task: Build the component that shows one message with Markdown and no raw HTML.
- Serves: AC-10, AC-12
- Owner: MCP
- After: T1, T2
- Files in scope: `src/components/MessageBubble.tsx`
- Check: a message with a list, a code block and a link renders correctly; a message containing `<script>alert(1)</script>` and `<img src=x onerror=alert(1)>` is shown as text and nothing runs; user and assistant messages look different.
- Status: done. see `checklist.md` AC-10, AC-12 (PASS); `npm test` green.

### T7: Conversation list and confirm dialog

- Task: Build the sidebar list (new, switch, delete, clear all data) and the confirmation dialog it uses.
- Serves: AC-5, AC-6, AC-12
- Owner: guardrails
- After: T1, T2
- Files in scope: `src/components/ConversationList.tsx`, `src/components/ConfirmDialog.tsx`
- Check: manual, with placeholder data. Each item shows title and date; Delete and Clear all open the dialog; Cancel removes nothing and Confirm calls the delete callback; the dialog closes with Escape and can be used with the keyboard.
- Status: done. see `checklist.md` AC-5, AC-6, AC-12 (PASS); `npm test` green.

### T8: Composer

- Task: Build the input box with Send and Stop buttons, Enter and Shift+Enter handling, and the length check.
- Serves: AC-3, AC-4, AC-8, AC-12
- Owner: guardrails
- After: T1, T2
- Files in scope: `src/components/Composer.tsx`
- Check: manual. Enter sends and Shift+Enter adds a new line; an empty message is not sent; a message over the limit shows the limit and keeps the text; while `streaming` is true the Stop button replaces Send and calls the stop callback.
- Status: done. see `checklist.md` AC-3, AC-4, AC-8, AC-12 (PASS); `npm test` green.

### T9: Error banner

- Task: Build the error banner with a message and a Retry button.
- Serves: AC-9
- Owner: MCP
- After: T1, T2
- Files in scope: `src/components/ErrorBanner.tsx`
- Check: manual. The banner shows the message it is given and a Retry button that calls the retry callback; it has an accessible role (`alert`); it can be dismissed.
- Status: done. see `checklist.md` AC-9 (PASS); `npm test` green.

### T10: Privacy notice

- Task: Build the privacy notice component.
- Serves: AC-11
- Owner: RAG
- After: T1
- Files in scope: `src/components/PrivacyNotice.tsx`
- Check: reading the component shows that it says: conversations are stored only in this browser, do not use the app on a shared computer, and the notice will be extended when an AI provider is connected.
- Status: done. see `checklist.md` AC-11 (PASS); `npm test` green.

### T11: Chat window

- Task: Build the chat window that shows messages, calls the responder with the trimmed history, streams the reply, and handles Stop and Retry.
- Serves: AC-1, AC-2, AC-3, AC-9, AC-14
- Owner: App
- After: T4, T5, T6, T8, T9
- Files in scope: `src/components/ChatWindow.tsx`
- Check: manual. A sent message gets a streamed demo reply; the second reply states the right number of history messages; Stop keeps the partial text; a `/fail` message shows the banner and Retry sends it again with the text kept; `ChatWindow` imports only the `Responder` type, not `stubResponder`.
- Status: done. see `checklist.md` AC-1, AC-2, AC-3, AC-9, AC-14 (PASS); `npm test` green.

### T12: Page assembly and layout

- Task: Compose the page (sidebar, chat window, notice), choose the responder in one place, and make the layout responsive.
- Serves: AC-5, AC-6, AC-7, AC-11, AC-12, AC-14
- Owner: App
- After: T7, T10, T11
- Files in scope: `app/page.tsx`, `app/layout.tsx`
- Check: manual checklist. Conversations survive a reload; the layout works at 375 px and on desktop (the sidebar collapses on narrow screens); the notice is visible; the browser's network tab shows no requests other than the app's own files; swapping `stubResponder` for another function in `page.tsx` is the only change needed to change the responder.
- Status: done. see `checklist.md` AC-5, AC-6, AC-7, AC-11, AC-12, AC-14 (PASS); `npm test` green.

### T13: Verification against criteria

- Task: Check every acceptance criterion and record the result; defects become separate tasks.
- Serves: AC-1 to AC-14
- Owner: guardrails (reviewer: App)
- After: T12
- Files in scope: `specs/chat-ui/checklist.md` (results only; no code changes)
- Check: each of AC-1 to AC-14 is marked passed or failed with brief evidence. Also checked: corrupted storage data, a very long message, rapid Stop, deleting the active conversation, and the built client bundle for third-party script URLs.
- Status: done. AC-1 to AC-14 recorded as PASS in `checklist.md` by Artem Ankudinov (`fdb14e8`).

### T14: README

- Task: Write the README so a new person can run the app locally.
- Serves: AC-13
- Owner: App (reviewer: MCP)
- After: T12
- Files in scope: `README.md`, `.env.example`
- Check: a new person runs the app locally using only the README; the README says that this version has no AI model and uses a demo responder; `.env.example` contains no secrets.
- Status: done. README written for the stub version; later extended by `agent` T17 for the live agent.

## Layers

- Layer 1: T1.
- Layer 2: T2, T10.
- Layer 3: T3, T4, T6, T7, T8, T9.
- Layer 4: T5.
- Layer 5: T11.
- Layer 6: T12.
- Layer 7: T13, T14.
- Can run in parallel: T10 together with T2 (T10 needs only T1), and all of Layer 3 (each task has its own file and needs only T1 and T2); T13 and T14 (a review that changes no code, and documentation). T5 can start as soon as T3 is merged, while the rest of Layer 3 is still open.

## Working rules

- One branch per task: `feature/chat-ui-T<number>`, merged through a pull request with a reviewer.
- Work only in the files listed in your task's "Files in scope". If you need to touch someone else's file, agree on it in the team chat first.
- A task is done when its check passes, not when the code is written.
- Never paste a real API key into the repository, issues, pull requests or chat screenshots. This feature has no key, but the rule holds for every feature.
