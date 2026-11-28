# basic-chat: specification

> Status: re-planned. Split into `chat-ui` and `agent`; see `tasks.md` for where each task went.

## User goal

A job seeker opens the web app, enters their own OpenRouter API key once, and chats with an AI career assistant about their job search: a vacancy, a CV, interview preparation. The conversation can be continued, and after a page reload the conversations are still there because they are stored in the browser.

This is the first feature and the foundation for the rest. At this stage the agent has no tools and only answers. Vacancy matching, CV generation, mock interviews and quizzes arrive in later features.

## Scenarios

- First run, no key. The user opens the app and sees a short setup prompt: what an OpenRouter key is, where to get one, and a field to paste it. The chat input is disabled until a valid key is saved.
- Key setup. The user pastes the key, optionally chooses "Remember on this device" and presses "Test and save". The app confirms the key works and the chat becomes available.
- New conversation. The user sees an empty chat, types a question such as "What does this requirement in a vacancy mean?" and presses "Send". The answer appears gradually (streaming).
- Follow-up. The user asks a clarifying question. The assistant answers using the earlier messages of the same conversation.
- Several conversations. The user starts a new conversation and switches between them in a sidebar. Each has a title (taken from the first message) and a date.
- Persistence. The user reloads the page or closes the tab and comes back. All conversations are still there. The key is still there only if the user chose "Remember on this device"; otherwise the app asks for it again.
- Model choice. The user picks a model from a short list (including free models where available) or types a model ID. The choice is remembered.
- Deletion. The user deletes one conversation or clears all data. Clearing all data can also remove the stored key. A separate "Remove key" action is always available.
- Key or provider problems. The key is invalid or revoked, the account has no credit, the rate limit is hit, the provider is down, or there is no network. The user sees a distinct, clear message (with a link to settings when the key is the cause), does not lose their text, and can retry.
- Stop generation. The user presses "Stop" while the answer is streaming. Generation stops and the text received so far stays.

## Acceptance criteria

- AC-1: The user sends a message and gets a model answer in the chat window. The answer is streamed, not shown as one block.
- AC-2: The model receives the earlier messages of the current conversation, so follow-ups work ("make it shorter" refers to the previous answer).
- AC-3: The user can create a new conversation, switch between conversations and delete a conversation. The sidebar shows the title and date.
- AC-4: After a page reload all conversations and messages are preserved. The data lives only in the browser (localStorage or IndexedDB); nothing is stored on the server.
- AC-5: The app contains no LLM key of its own. The user's key is never stored or logged on the server, never placed in a URL, never committed to Git, and never appears in responses or error messages. It travels only in a request header from the browser to `/api/chat` (and the key check route), which forwards it to the provider for that single request.
- AC-6: On any error (network, provider failure, non-2xx response) a clear message is shown, the typed text is kept, and retrying takes one click.
- AC-7: The message length and the number of history messages sent to the model are limited. Exceeding a limit produces a clear message, not a server error.
- AC-8: The system prompt sets the role of a career assistant: helps with job search, CV and interview preparation; answers in the user's language; never invents facts about the user's experience or invents sources; says honestly when it does not know; does not promise that the user will or will not be hired.
- AC-9: The UI shows a privacy notice: message text and the API key pass through our server to the LLM provider (the server does not store them); conversations are stored only in this browser; do not use the app with your key on a shared computer; do not paste personal data you do not want sent to the model provider (phone, address, ID numbers, other people's data).
- AC-10: The app works on phone and desktop (responsive layout), and the chat is keyboard accessible (Enter sends, Shift+Enter inserts a new line).
- AC-11: The app builds and runs locally following the README, and `.env.example` lists the required non-secret variables (it contains no LLM key).
- AC-12: With no key saved, the chat input is disabled and a setup prompt explains how to get an OpenRouter key and where to paste it. The user can enter the key, test it and save it; an invalid key is rejected with a clear message. A key that looks unusual (for example, not the expected prefix) gives a warning, not a hard block.
- AC-13: The key is stored separately from conversations. By default it is kept for the browser session only; an explicit "Remember on this device" option keeps it in localStorage. The key is masked in the UI after saving, "Remove key" deletes it at any time, and "Clear all data" offers to remove it too.
- AC-14: Key and account problems produce distinct messages: invalid or revoked key (401/403), no credit (402), rate limit (429), provider unavailable (5xx). Each message names the likely cause and what to do; key-related ones link to key settings. The conversation and typed text are kept.
- AC-15: The user can choose the model from a short list or enter a custom model ID, and the choice persists. The UI states that usage is billed to the user's own OpenRouter account and that some models are free.

## Non-goals

- Tool calling, MCP, Agent Skills (feature `mcp-tools`).
- Retrieval over the user's profile and vacancies (feature `rag-materials`).
- Job-specific screens: vacancy input, profile, match report, CV generator, mock interview, quiz (feature `job-workspace` and the features it uses).
- Guardrails: content filters, human approval, detailed rate limits (feature `guardrail`). Only basic length limits (AC-7) are in scope here.
- Automatic replacement of sensitive values with placeholders, and the sensitive / non-sensitive profile split (features `guardrail` and `rag-materials`). In this feature the privacy notice (AC-9) is the only protection for pasted personal data.
- A team-owned shared key, a server-side key vault, accounts, login, cross-device sync, a server-side database.
- Billing, usage dashboards or spending caps (users manage this in their OpenRouter account).
- Several providers in the UI. OpenRouter first; others only if time allows.
- File and image uploads, voice input.
- Exporting conversations (maybe later).
- Production deployment: done during the capstone. Here it is enough to run locally and have a deployment-ready configuration.

## Action boundaries

- Always: answer with text within the current conversation.
- Always: answer in the user's language, clearly and practically.
- Always: say when it does not know instead of inventing facts or sources.
- Always: use the user's own key and chosen model for the request, only for that request.
- Ask first: at this stage the agent takes no actions other than answering, so nothing needs approval.
- Ask first: saving the key beyond the browser session ("Remember on this device") needs an explicit user choice; it is never on by default.
- Ask first: once tools arrive (`mcp-tools`), every action with side effects (writing, sending, deleting, external requests carrying user data) goes through confirmation. The rules are defined by the `guardrail` feature.
- Never: store, log or echo the user's API key on the server, in URLs, in error messages or in analytics.
- Never: show the full key again after it is saved, or ask for it anywhere other than the key settings.
- Never: add third-party scripts or analytics that could read the key from the page.
- Never: send conversations to the server for storage.
- Never: invent experience, skills, employers, dates or numbers for the user, or state that they will or will not get a job.
- Never: pretend to have performed an action or found a source when it did not.

## Open questions

- Which exact limits for message length and history? Initial proposal: 4000 characters and the last 20 messages. Open.
- Markdown and code block rendering in answers: enable now or later? Recommendation: now, with raw HTML disabled. Open.
- localStorage or IndexedDB for conversations? Default is localStorage (simpler). Later features add profile and vacancy data, so switch to IndexedDB if storage gets tight. Open.
- Which models go in the default list, which one is preselected, and which of them call tools reliably (needed by `mcp-tools`)? Check on OpenRouter's current model list before the capstone. Open.
- UI language: Ukrainian, English, or a switch? The assistant already answers in the user's language (AC-8). Open.