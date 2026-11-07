# chat-ui: specification

## User goal

A job seeker opens the web app and sees a working chat interface: a list of conversations, a message window and an input box. They can write messages, start and switch conversations, and find everything still there after a page reload, because it is stored in their browser.

This is the first feature and the foundation for the rest, so it is deliberately small. It contains only the app's user interface and local storage. There is no AI model, no API key and no server call here: replies come from a stub responder behind a `Responder` interface. The next feature, `agent`, replaces the stub with the real agent without changing the UI.

## Scenarios

- First open. The user sees an empty chat with a short welcome text, an enabled input box and the privacy notice. No setup is needed.
- Send a message. The user types "Hello" and presses Send. The message appears in the list, and the stub's reply streams in word by word, labelled "Demo reply, no AI connected yet".
- Follow-up. The user sends a second message. The stub's reply states how many earlier messages it received, which shows that the conversation history reaches the responder.
- Several conversations. The user starts a new conversation and switches between conversations in the sidebar. Each shows a title (the start of the first message) and a date.
- Persistence. The user reloads the page or closes the tab and comes back. All conversations and messages are still there.
- Delete. The user deletes one conversation, or clears all data. In both cases the app asks for confirmation first.
- Stop. The user presses Stop while a reply is streaming. Streaming ends and the text received so far stays.
- Error. The user sends a message containing `/fail`. The stub fails, an error banner appears with a Retry button, and the typed text is kept.
- Too long. The user pastes more than the allowed number of characters. A clear message says what the limit is, the text stays in the input, and nothing is sent.
- Damaged storage. The stored data is corrupted. The app starts with an empty list and does not crash.

## Acceptance criteria

- AC-1: The user sends a message and sees it in the chat window. The stub reply appears gradually, not as one block.
- AC-2: The responder receives the earlier messages of the current conversation, trimmed to the last `MAX_HISTORY_MESSAGES`.
- AC-3: While a reply streams, a Stop button is shown. Pressing it ends the stream and keeps the partial text.
- AC-4: Enter sends the message and Shift+Enter inserts a new line. An empty or whitespace-only message is not sent.
- AC-5: The user can create a conversation and switch between conversations. The sidebar shows the title and date of each.
- AC-6: Deleting one conversation and clearing all data each ask for confirmation, and nothing is removed if the user cancels.
- AC-7: After a reload all conversations and messages are preserved. Data lives only in the browser (localStorage). Nothing is sent to a server: while using the app, the browser makes no requests other than loading the app's own files. Corrupted stored data does not break the app.
- AC-8: A message longer than `MAX_MESSAGE_CHARS` is not sent. A clear message names the limit and the text is kept in the input.
- AC-9: When the responder fails, an error banner shows a clear message and a Retry button. The typed text is kept and Retry sends it again with one click.
- AC-10: Message text is rendered as Markdown (lists, code blocks, links). Raw HTML in a message is shown as text and never executed.
- AC-11: A privacy notice is visible in the UI. It says that conversations are stored only in this browser, that the app should not be used on a shared computer, and that the notice will be extended when an AI provider is connected.
- AC-12: The layout works at 375 px width and on desktop. The chat is usable with the keyboard alone, and controls have accessible names.
- AC-13: The app builds and runs locally by following the README. `.env.example` lists only non-secret variables. The page loads no third-party scripts, and the security headers (including a CSP) are set.
- AC-14: The chat components talk to the responder only through the `Responder` interface. Replacing the stub with another responder is a one-line change in the page, with no edits to the UI components.

## Non-goals

- Any LLM call, API key, model choice or provider error handling (feature `agent`).
- Tool calling, approval of agent actions, MCP, Agent Skills (features `agent`, `tools`, `mcp`, `skills`).
- Retrieval over the user's materials (feature `rag`).
- Job-specific screens: vacancy input, profile, match report, CV generator, mock interview, quiz.
- Guardrails beyond the basic length limit in AC-8 (feature `guardrail`).
- Accounts, login, cross-device sync, a server-side database.
- File and image uploads, voice input, exporting conversations.
- Production deployment. Here it is enough to run locally with a deployment-ready configuration.

## Action boundaries

- Always: keep conversations only in the browser (localStorage).
- Always: render message text as Markdown with raw HTML disabled.
- Always: keep the user's typed text when something fails.
- Ask first: deleting a conversation and clearing all data are irreversible, so both show a confirmation dialog and do nothing until the user confirms.
- Ask first: this feature has no agent, so no agent action needs approval here. The approval rules for agent actions (tools that write or send data) are defined in `agent` and extended in `tools` and `mcp`.
- Never: send conversation content to any server or third party.
- Never: add third-party scripts or analytics to the page.
- Never: execute HTML or scripts that appear in message text.

## Open questions

- Which exact limits? Proposal: `MAX_MESSAGE_CHARS` = 4000 and `MAX_HISTORY_MESSAGES` = 20. Open, confirm with the team.
- localStorage or IndexedDB for conversations? Default is localStorage behind a storage interface; switch to IndexedDB if later features (profile, vacancies) make it tight. Open.
- UI language: Ukrainian, English, or a switch? Open. The first version is English only.
- Markdown in messages: yes, with raw HTML disabled (decided in the plan).
