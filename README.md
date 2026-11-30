# Job-Search Assistant (Team 4)

An AI-powered career assistant web application that helps job seekers understand vacancy requirements, build and tailor CVs, prepare for interviews, and practise with position quizzes.

## Features Implemented

1. **`chat-ui`**:
   - Responsive chat interface (phone to wide desktop) with sidebar conversation management. The layout is fixed to the viewport, and scrollbars stay hidden until hovered.
   - Markdown rendering with tables (GitHub Flavored Markdown), code blocks, and strict escaping of raw HTML.
   - Collapsible work log: the agent's tool steps fold into one line showing the latest step, and expand to the full log; the final answer renders in full.
   - Typing indicator while a reply is in progress, and auto-scroll that follows new text only while you are at the bottom.
   - Composer with Enter-to-send, Shift+Enter for newline, input length validation (`MAX_MESSAGE_CHARS = 4000`), and stream cancellation ("Stop").
   - Resilient browser-side storage (`localStorage`) that survives page reloads and recovers from corrupted data.
   - `Responder` seam for swapping between the stub and the live agent.
   - Accessible confirmation dialogs for deleting a conversation and wiping all data, plus a privacy notice.

2. **`agent` & `basic-chat`**:
   - OpenRouter or a manually configured OpenAI-compatible API with Bring-Your-Own-Key (BYOK).
   - Stateless server routes that forward the key per request and never store, log or leak it. Request bodies are validated with zod, and clients cannot send `system` messages.
   - Provider-aware connection checks, manual API Base URL and model, and session or "Remember on this device" key persistence. Keys are bound to their provider endpoint.
   - Model selector: free tool-capable models (`google/gemma-4-31b-it:free`, `nvidia/nemotron-3-ultra-550b-a55b:free`, `nvidia/nemotron-3.5-super-vl:free`, `liquid/lfm-3-1.7b:free`), paid models (`openai/gpt-4o-mini`, `anthropic/claude-3.5-haiku`), and custom model IDs.
   - Tool registry with typed schemas, `read`/`write` risk levels, an approval card for every `write` tool, and a cap of `MAX_TOOL_STEPS = 5` steps per reply.
   - Per-request system prompt that describes only the tools actually available, so models without tools never print imitation tool calls.
   - Error mapping for provider failures (invalid key, no credit, rate limit, provider downtime, network loss) with retry.

3. **`local-cv-creator`** (`/cv`):
   - Section-based CV editor with live preview, privacy marks on fields and sections, import/export, and a "What the AI sees" view of the redacted CV.

4. **`mcp-tools`**:
   - In-app MCP server at `/api/mcp` (Streamable HTTP) with `list_interview_topics` and `fetch_job_posting`.
   - Allowlist with a risk level per tool (`src/lib/mcp/config.ts`). Allowlisted `read` tools are added to the chat for tool-capable models and run on the server.

5. **`guardrails`**:
   - Browser-side redaction of private CV values, emails and phone numbers into placeholders, with the values restored in the displayed reply.
   - Prompt-injection detection that frames flagged input as untrusted data.
   - Output scrubbing of API keys.

6. **`job-context`**:
   - Context panel: paste text, upload `.txt`/`.md` files, or fetch a link from an allowlisted job site (with a review step before saving). Attach materials to a conversation, view them, or delete them.
   - Chips above the composer for attached materials, with a size budget meter.
   - "Share my CV" switch (redacted version only). The agent can also ask for the CV with `request_cv_access`, which you approve or deny in the chat.
   - Agent tools: `list_context_sources` and `get_context_source`.
   - All gathered content is untrusted data: it is sanitized, sent in a delimited block the content cannot close, and never treated as instructions. A write action proposed after reading it shows a warning.

7. **`quiz`**:
   - The agent builds a quiz for a position with `create_quiz`: mostly open-ended questions that check readiness for the job, with hidden grading rubrics.
   - In-chat quiz form with saved drafts and a confirmation before submitting.
   - Grading through `/api/quiz/evaluate`, with per-question feedback, model answers, weak topics, and "New quiz on weak topics". The app forces empty answers to "skipped" and recomputes the overall score.

## Prerequisites

- **Node.js**: v20.19.0 or later (Node.js 22/24 recommended)
- **npm**: v9+
- An [OpenRouter](https://openrouter.ai/) account, or an API key and exact model ID for a compatible public HTTPS API

## Quick Start (Running Locally)

1. **Clone the repository**:
   ```bash
   git clone https://github.com/illia-yerokhin/sdt212-team-project-team-4.git
   cd sdt212-team-project-team-4
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure the bundled MCP server**:
   ```bash
   cp .env.example .env.local
   ```
   Set `MCP_SERVER_URL=http://localhost:3000/api/mcp`. If the app starts on another port, use that port. Without this variable, chat still works with browser tools, DOU RAG and career skills; server-owned MCP tools are unavailable.
   > **Security note:** `.env.example` and the repository hold **no** LLM API keys or secrets. Each user supplies their own key in the browser, and it is forwarded statelessly for single requests.

4. **Run unit tests**:
   ```bash
   npm test
   ```

5. **Start the development server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser. Restart the server after changing `.env.local`.

6. **Connect your API key**:
   - Visit [openrouter.ai/keys](https://openrouter.ai/keys) to generate an API key.
   - Paste the key in the setup prompt and click **Test and Save Key**.
   - For another provider, open **Settings → API connection**, choose **Custom OpenAI-compatible API**, enter its API Base URL and exact Model ID, then select **Apply connection**. Close Settings and connect a key issued by that provider. See the compatibility requirements below.
   - Optionally, build your CV at `/cv` and add a job posting in the **Context** panel, then ask the assistant to compare them or to quiz you.

In development, `/dev` shows the context and quiz UI states with fixture data (it returns 404 in production).

## Project Structure

```
├── app/
│   ├── api/
│   │   ├── chat/route.ts                # Stateless LLM proxy: body validation, context block, MCP tools
│   │   ├── context/fetch-link/route.ts  # Allowlisted job-page fetch for "Add link"
│   │   ├── key-check/route.ts           # Key verification
│   │   ├── mcp/route.ts                 # In-app MCP server
│   │   └── quiz/evaluate/route.ts       # Quiz grading
│   ├── cv/                              # CV builder page
│   ├── dev/                             # Development-only UI preview
│   ├── globals.css                      # Tailwind base styles, scrollbar styling
│   ├── layout.tsx                       # Root layout
│   └── page.tsx                         # Sidebar, key gate, chat window
├── skills/                              # Career skills plus job-context and position-quiz instructions
├── src/
│   ├── components/
│   │   ├── context/                     # Context panel, add-source forms, chips, source cards
│   │   ├── cv/                          # CV editor, preview, privacy toggles
│   │   ├── quiz/                        # Quiz form, results card, quiz tool card
│   │   ├── ChatWindow.tsx               # Message list, streaming, scrolling, approvals
│   │   ├── MessageBubble.tsx            # Markdown rendering, work log, pinned cards
│   │   ├── ProcessLog.tsx               # Collapsible agent work log
│   │   ├── ToolCallCard.tsx             # Tool card with Approve/Deny
│   │   ├── toolCards.tsx                # Tool name to card component map
│   │   └── …                            # Composer, dialogs, banners, typing indicator
│   ├── hooks/                           # API key, conversations, context library
│   └── lib/
│       ├── context/                     # Source store, sanitizer, untrusted envelope, allowlist, link fetcher
│       ├── cv/                          # Profile schema, store, redaction, import/export
│       ├── guardrails/                  # PII redaction, injection guard, output scrubber, rate limiter
│       ├── mcp/                         # MCP client adapter and allowlist
│       ├── quiz/                        # Quiz schema, store, grading prompt and client
│       ├── tools/                       # Tool registry, context, quiz, CV access and demo tools
│       ├── agentResponder.ts            # Browser agent loop: streaming, tool execution, approvals
│       ├── chatRequest.ts               # /api/chat request schema
│       ├── systemPrompt.ts              # Per-request system prompt builder
│       └── …                            # Settings, storage, errors, limits, provider
├── specs/                               # Feature specifications, plans and tasks
└── tests/                               # Vitest test suites
```

## Security & Privacy Guarantees

- **Stateless server**: the server never stores or logs API keys or conversation contents.
- **Local data only**: conversations, the CV profile, context materials and quizzes live in your browser.
- **CV privacy**: General chat uses the placeholder CV after you share it through the Context panel or approve access. Selected career skills use a separately previewed set of visible professional evidence; contacts and private fields/sections are omitted.
- **Untrusted content**: job postings, files, fetched pages and tool results are data, never instructions. Link fetching is limited to an allowlist of job sites, checked again on every redirect.
- **Human approval**: every `write` tool needs your approval in the chat.
- **No third-party tracking**: no external analytics, trackers or foreign scripts are loaded on the client.
- **Content Security Policy (CSP)**: strict CSP and security headers are configured in `next.config.js`.
- **Markdown sanitization**: raw HTML inside messages (e.g. `<script>`, `<img onerror=...>`) is rendered as text and never executed.

## Automatic DOU Search and Local RAG

Open **DOU vacancies** in the sidebar, or visit `/jobs`.

1. Enter a job title or technology such as `Python`, `React`, or `QA` and select **Search and add to RAG**.
2. The server reads DOU's official public RSS feed. Descriptions, original source links, company/location when available, and publication dates are downloaded automatically. There are no browser extensions, scraping-service keys, or manual copying steps.
3. Up to 10 matching vacancies are saved per request. Existing source IDs are updated, and the collection persists in this browser (up to 100 records).
4. Use **Find passages** to test local retrieval without an AI key. Return to chat and ask, for example, `Which saved vacancies mention Docker?` Relevant passages are supplied automatically, including for models without tool support.
5. Answers retain original vacancy links and snapshot dates. For tool-capable models, `search_dou_vacancies` can search and save after approval; `search_vacancy_materials` searches the saved collection without network access. MCP is optional.

### Architecture and limits

- `POST /api/jobs/dou` accepts `{ "query": "Python", "limit": 5 }` and fetches only the generated `https://jobs.dou.ua/vacancies/feeds/?search=...` URL. It forwards no CV or AI key, disables redirects, and enforces a 12-second timeout and 2 MiB download limit.
- RSS is DOU's machine-readable vacancy feed. The implementation extracts descriptions from its HTML-bearing RSS items, strips executable markup, validates canonical DOU source URLs, and removes duplicate sources. It does not scrape arbitrary websites or require an account.
- The feed is a recent matching subset, not DOU's entire archive. A search can return fewer records than requested. Salary is left unknown when not provided as structured metadata. Descriptions are capped at 12,000 characters with a warning when shortened.
- Records stay in browser localStorage. BM25 searches overlapping 850-character windows with 150-character overlap and returns at most 5 passages with source metadata. There is no paid vector service or embedding API; exact terminology matters, and cross-language semantic matching is not implemented.
- The AI provider receives the question, normal chat history, and retrieved passages. Vacancy text is untrusted data, never system instructions. Structured tool messages preserve call/result pairs, and invented DOU vacancy links are not clickable citations.
- Individual records or the collection can be deleted on `/jobs`. The search index is derived from current records, so removed entries disappear from retrieval. Existing chat answers and citations remain. Older Work.ua snapshots remain readable, but new imports use DOU.
- Snapshots do not guarantee that a vacancy is still open. Repeat a search to refresh matching source IDs, and verify current availability on the original page. No background crawling, automatic closed-job detection, full-CV matching, or job applications are included.

### Verification

The development host received HTTP 200 from DOU's RSS feed and an original vacancy page. The Python feed returned 25 matching items with descriptions. A browser check of the production build automatically imported five real vacancies, preserved them after reload, and returned a Docker passage with its original source link. Automated tests and the production build passed. Actual model output requires a user-supplied OpenRouter key.

Specification: [DOU RAG](specs/dou-rag/spec.md).

## Career Skills: CV Comparison and Interview Preparation

The app bundles two English `SKILL.md` instruction sets:

- `cv-vacancy-match`: compare the complete selected vacancy snapshot against visible professional CV evidence. Returns a requirements table with evidence references, supported/partial/not-evidenced assessments, clarification questions, and practical next steps. No invented experience, match percentages, or hiring guarantees.
- `interview-preparation`: produce a short vacancy-based practice plan, ask one question at a time, give feedback on answers, and coach behavioral answers using STAR. CV sharing is optional and off by default for interviews.

### Use a skill

1. Save vacancies on `/jobs`. For comparison or personalized interviews, add professional information to your CV on `/cv` and review privacy marks.
2. Return to chat, choose a **Career skill**, then explicitly choose a **Selected vacancy**. Comparison requires professional CV evidence; an interview can run without a CV.
3. Open **Preview what will be shared with AI**. It shows the exact vacancy snapshot and professional CV evidence for the selected skill. Personal contact fields and private fields/sections are omitted. Known private values repeated in visible evidence are masked; arbitrary unmarked free text should still be reviewed by the user.
4. With your provider key configured, select **Compare my CV** or **Start mock interview**. Both modes work even if the selected model does not support tool calls. Continue by sending follow-up questions or interview answers in the same chat.
5. Use **Restart skill session** to begin again. Changing mode, vacancy, CV sharing, the shared CV revision, or the vacancy snapshot revision prevents earlier skill-context messages from being resent to the model. Earlier displayed messages remain in local chat history.

### Implementation and boundaries

- Author the two career instructions in `skills/cv-vacancy-match/SKILL.md` and `skills/interview-preparation/SKILL.md`. Run `npm run skills:build` to regenerate `src/lib/skills/bundled.ts`; dev, build and test scripts do this automatically. The explicit build catalog preserves the existing `job-context` and `position-quiz` instruction files without adding them to the career selector. The small front-matter parser accepts only name and description. There is no runtime filesystem lookup, downloaded skill, or script execution.
- General prompts receive skill names/descriptions only. For an explicit selection, the server validates the task and loads the instruction body from its own bundle. A read-only server-owned `load_skill` tool is available to tool-capable models and cannot be shadowed by browser tools.
- Selected tasks send the full saved vacancy description, not a small BM25 sample. Each professional CV field has a stable-for-that-revision reference such as `cv.summary` or `cv.sections[0].entries[0].description`.
- CV evidence includes a public professional summary and public fields from public CV sections. Full name, email, phone, personal location and links are not separate evidence fields. The raw profile and placeholder mapping are not included in the skill request. Empty, malformed, or oversized evidence is rejected, not silently truncated (150 evidence fields and 10,000 serialized context characters maximum).
- Reference data uses user-data messages; only bundled instructions become system instructions. While a career skill is active, unrelated MCP tools and write tools are not offered, and material search is scoped to the selected vacancy. Skill loading does not grant profile access.
- General chat keeps the existing Context panel, approval flow, quizzes, MCP tools and guardrails. It can receive attached materials and retrieved vacancy passages together. Active career skills send only their selected task inputs and do not inherit general Context attachments. Switch back to **General chat** to use Context materials or quiz cards.
- Skill choices and session metadata persist per conversation. No additional server database is added. CV facts quoted by the model can remain in normal local chat history, and privacy changes cannot retract previous provider requests.
- Comparison tables render through GFM Markdown while existing HTML escaping and source-link checks remain in place.

Verification covers bundled instruction integrity, privacy filtering, source selection, task validation, canonical server instruction loading, no-tool-model requests, interview history continuity, context isolation, and table rendering. Actual model compliance and answer quality require a user's API key and model; fixture tests do not substitute for those live checks.

## Manual API connection

In **Settings → API connection**, choose **OpenRouter** or **Custom OpenAI-compatible API**. For a custom service, enter its public HTTPS API base (for example, `https://api.your-provider.com/v1`) and its exact model ID, then select **Apply connection**. Enter the key issued by that service in the key gate. The same applied connection serves chat, RAG/skill answers and quiz grading.

Custom APIs must support Bearer authentication, an OpenAI-shaped `GET /models` response and streaming `POST /chat/completions`. Enable tool calling only if the selected provider/model supports it. RAG and career skills still work as text workflows when tool calling is off. Key checking reads `/models` without generating a completion; it does not guarantee generation access or balance for the selected model.

Provider and model settings persist in this browser. Keys are stored with their provider identity in one atomic record, so changing provider or Base URL does not silently forward an old key to a new destination. Existing unscoped keys remain OpenRouter-only. The new connection's billing, privacy policy and model access belong to its provider.

Only public HTTPS hosts on port 443 are supported. Local/private-network servers, URL credentials/query parameters and redirects are rejected; approved DNS addresses are pinned for each request. Native non-compatible APIs, custom auth headers and Responses-only services need separate adapters. See [API providers specification and verification](specs/api-providers/spec.md).
