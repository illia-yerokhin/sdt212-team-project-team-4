# chat-ui: technical plan

## Choices

- Framework: Next.js + TypeScript. Client and server routes live in one repository, with native deployment on Vercel free. This feature uses only the client side; the server routes arrive with `agent`.
- UI: React + Tailwind CSS, and `react-markdown` without raw HTML for message text. This gives a fast responsive layout and no script injection through message content.
- Responder seam: the chat talks to a `Responder` function, `respond({ history, signal })`, which returns a stream of events. The event type is a union that has only `{ type: "text", text }` for now, so `agent` can add tool-call and approval events without changing the signature. This feature ships `stubResponder`; `agent` adds `agentResponder` and swaps it in one line in `app/page.tsx`. This is what keeps the first feature small and the next one independent of the UI.
- Stub behaviour: it streams a fixed "Demo reply" word by word with a short delay, reports how many history messages it received, and throws an error when the message contains `/fail`. The delay and the error make streaming, Stop and Retry checkable without a model.
- Conversation storage: localStorage behind a thin `storage` interface (list, get, save, delete, clearAll). No database is needed, data stays in the browser, and IndexedDB can be swapped in later without UI changes.
- Limits: `MAX_MESSAGE_CHARS` and `MAX_HISTORY_MESSAGES` live in one file, with a `trimHistory` function. Later features reuse them, and `guardrail` can extend them.
- Security basics: no third-party scripts, strict CSP and other security headers in `next.config`.
- Tests: Vitest for storage, limits and the stub; a manual checklist for the UI.

## Components and files

```
app/
  layout.tsx              # page shell, fonts, metadata
  page.tsx                # composes sidebar + chat window + notice; the only place that chooses the responder
src/
  components/
    ChatWindow.tsx        # message list, streaming from the responder, Stop and Retry wiring
    MessageBubble.tsx     # one message, Markdown without raw HTML
    Composer.tsx          # input box, Send/Stop, Enter/Shift+Enter, length check
    ConversationList.tsx  # sidebar: new, switch, delete, clear all data
    ConfirmDialog.tsx     # confirmation for delete and clear all
    ErrorBanner.tsx       # error text + Retry
    PrivacyNotice.tsx     # privacy notice
  lib/
    types.ts              # Conversation, Message, ChatError
    limits.ts             # MAX_MESSAGE_CHARS, MAX_HISTORY_MESSAGES, trimHistory
    storage.ts            # interface and localStorage implementation
    responder.ts          # Responder type
    stubResponder.ts      # demo responder
  hooks/
    useConversations.ts   # conversation state + sync with storage
tests/
  limits.test.ts
  storage.test.ts
  stubResponder.test.ts
next.config.*             # security headers and CSP
.env.example              # non-secret settings only
README.md                 # running locally
```

## Data flow

1. On startup `useConversations` reads the list from `storage.ts` (a corrupted value is treated as empty). `page.tsx` renders the sidebar and the active conversation.
2. The user types in `Composer`. It checks the length against `limits.ts` and refuses an over-long or empty message with a clear text.
3. `ChatWindow` adds the user message, then calls the responder with `trimHistory(messages)` and an `AbortSignal`.
4. The responder yields `text` events. `ChatWindow` appends their text to the reply as they arrive. Stop aborts the signal and keeps the partial text.
5. When the stream ends, fails or is stopped, `useConversations` saves the conversation through `storage.ts`.
6. On failure `ErrorBanner` shows the message and Retry. The typed text is not cleared.

```mermaid
flowchart LR
  U[User] --> C[Composer]
  C --> W[ChatWindow]
  W -->|history + signal| R[Responder: stub now, agent later]
  R -->|text events| W
  W --> H[useConversations]
  H <--> S[(localStorage)]
```

## Agent task and tools

- Agent task: not used in this feature. There is no agent here; the stub only returns demo text. The agent, its setup and its tools are the feature `agent`.
- Tools: none. The `Responder` interface is the extension point: `agent` implements it, and nothing in the UI needs to change.

## Existing constraints

- This is the first feature, so there is no existing code. The file layout and the `Responder` and `storage` interfaces defined here are what later features build on, so changing them later costs every other feature.
- No server database: conversations exist only in a specific browser on a specific device.
- localStorage is limited to a few MB.
- Users may paste CV text into the chat. Here it never leaves the browser, but the privacy notice must already warn about shared computers and will be extended in `agent`.

## Risks and re-planning

- Open risk: a stub that is too different from the real agent could hide UI problems (for example slow first token, very long answers, tool-call cards). The `agent` feature re-runs the UI checklist with the real responder.
- Open risk: localStorage fills up once profile and vacancy data arrive. The storage interface makes a move to IndexedDB local to `storage.ts`.
- Assumption that would require re-planning: all data stays in the browser, with no sync across devices. If sync or accounts become a requirement, storage needs a new design.
- Assumption that would require re-planning: a stream of typed events is enough for the `Responder` type. `agent` adds tool-call and approval events to the union, and the components that render them are added in `agent` tasks. If the signature itself has to change, `chat-ui` is re-planned.
