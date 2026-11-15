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
   - Connection to OpenRouter with Bring-Your-Own-Key (BYOK).
   - Stateless server routes that forward the key per request and never store, log or leak it. Request bodies are validated with zod, and clients cannot send `system` messages.
   - Onboarding key gate with validation against OpenRouter, and session or "Remember on this device" persistence.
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

- **Node.js**: v18.18.0 or later (v20+ recommended)
- **npm**: v9+
- An [OpenRouter](https://openrouter.ai/) account with an API key (free models are available)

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

3. **Configure the environment** (required for tool-capable models):
   ```bash
   cp .env.example .env.local
   ```
   `.env.local` must contain `MCP_SERVER_URL=http://localhost:3000/api/mcp`. If `npm run dev` starts on another port, use that port. Without this variable, chat requests on tool-capable models fail with "MCP_SERVER_URL is required".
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

6. **Connect your OpenRouter key**:
   - Visit [openrouter.ai/keys](https://openrouter.ai/keys) to generate an API key.
   - Paste the key in the setup prompt and click **Test and Save Key**.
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
├── skills/                              # Agent skill files (job-context, position-quiz)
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
- **Redacted CV**: only the placeholder version of the CV reaches the model, and only after you share it.
- **Untrusted content**: job postings, files, fetched pages and tool results are data, never instructions. Link fetching is limited to an allowlist of job sites, checked again on every redirect.
- **Human approval**: every `write` tool needs your approval in the chat.
- **No third-party tracking**: no external analytics, trackers or foreign scripts are loaded on the client.
- **Content Security Policy (CSP)**: strict CSP and security headers are configured in `next.config.js`.
- **Markdown sanitization**: raw HTML inside messages (e.g. `<script>`, `<img onerror=...>`) is rendered as text and never executed.
