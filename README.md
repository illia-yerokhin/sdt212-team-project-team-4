# Job-Search Assistant (Team 4)

An AI-powered career assistant web application that helps job seekers understand vacancy requirements, tailor CVs, prepare for mock interviews, and practice quiz questions.

## Features Implemented

1. **`chat-ui`**:
   - Responsive chat interface (mobile 375px to desktop) with sidebar conversation management.
   - Message bubble rendering with Markdown formatting, syntax highlighting for code blocks, and strict escaping of raw HTML.
   - Composer with Enter-to-send, Shift+Enter for newline, input length validation (`MAX_MESSAGE_CHARS = 4000`), and active stream cancellation ("Stop").
   - Resilient browser-side storage (`localStorage`) surviving page reloads with graceful error recovery on corrupted data.
   - Seam architecture with `Responder` interface allowing plug-and-play swapping between stub and live agent.
   - Clear and accessible confirmation dialogs for conversation deletion and full data wipe.
   - Privacy notice detailing client-side storage and data protection.

2. **`agent` & `basic-chat`**:
   - Direct connection to OpenRouter LLM provider using Bring-Your-Own-Key (BYOK) architecture.
   - Stateless server proxy routes (`/api/chat` and `/api/key-check`) that forward keys per-request and never persist, log, or leak API keys.
   - Onboarding key gate with instant validation against OpenRouter's API, format prefix checks, and session vs. `localStorage` ("Remember on this device") persistence.
   - Dynamic model selector featuring free models (`meta-llama/llama-3.3-70b-instruct:free`, `google/gemini-2.0-flash-exp:free`), tool-capable models, and custom model ID support.
   - Tool calling registry with typed schemas, risk classifications (`read` vs. `write`), and execution limits (`MAX_TOOL_STEPS = 5`).
   - Read-only demo tool: `get_current_datetime` (fetches client timestamp and time zone without approval).
   - Write-only demo tool: `rename_conversation` (enforces explicit user approval card before mutating conversation state).
   - Error mapping for provider failures (401/403 invalid key, 402 no credit, 429 rate limit, 5xx server downtime, network loss) with retry buttons.

## Prerequisites

- **Node.js**: v18.18.0 or later (v20+ recommended)
- **npm**: v9+
- An [OpenRouter](https://openrouter.ai/) account with an API key (free tier models available)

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

3. **Configure environment (optional)**:
   Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
   > **Important Security Note:** `.env.example` and the server repository hold **NO** LLM API keys or secrets. All LLM keys are supplied by each user in their own browser and forwarded statelessly for single requests.

4. **Run unit tests**:
   ```bash
   npm test
   ```

5. **Start development server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

6. **Connect your OpenRouter key**:
   - Visit [openrouter.ai/keys](https://openrouter.ai/keys) to generate an API key.
   - Paste the key in the assistant's setup prompt and click **Test and Save Key**.
   - Start chatting!

## Project Structure

```
├── app/
│   ├── api/
│   │   ├── chat/route.ts        # Stateless LLM proxy with tool loop & limits
│   │   └── key-check/route.ts   # Key verification endpoint
│   ├── globals.css              # Tailwind base styles
│   ├── layout.tsx               # Root page shell with security headers
│   └── page.tsx                 # Composes sidebar, key gate, chat window
├── src/
│   ├── components/
│   │   ├── ApiKeyGate.tsx       # First-run key onboarding gate
│   │   ├── ChatWindow.tsx       # Message list, streaming, Stop/Retry wiring
│   │   ├── Composer.tsx         # Input textarea with length checks & Enter send
│   │   ├── ConfirmDialog.tsx    # Accessible confirmation modal
│   │   ├── ConversationList.tsx # Sidebar conversation navigation
│   │   ├── ErrorBanner.tsx      # Provider & network error alerts
│   │   ├── MessageBubble.tsx    # Markdown rendering without raw HTML
│   │   ├── PrivacyNotice.tsx    # Data protection notice
│   │   ├── SettingsDialog.tsx   # Model selection & key management
│   │   └── ToolCallCard.tsx     # Tool call card with Approve/Deny buttons
│   ├── hooks/
│   │   ├── useApiKey.ts         # Key validation and lifecycle management
│   │   └── useConversations.ts  # Conversation state & storage sync
│   └── lib/
│       ├── agentLimits.ts       # MAX_BODY_BYTES, MAX_TOOL_STEPS
│       ├── agentResponder.ts    # Agent responder with streaming & tool execution
│       ├── errors.ts            # Provider status code to error kind mapping
│       ├── keyStore.ts          # Session / LocalStorage key management
│       ├── limits.ts            # Message length & history limit helpers
│       ├── provider.ts          # OpenRouter client builder
│       ├── responder.ts         # Responder interface & event types
│       ├── settings.ts          # Settings store & model catalog
│       ├── storage.ts           # LocalStorage conversation adapter
│       ├── stubResponder.ts     # Offline demo responder
│       ├── systemPrompt.ts      # Career assistant system instructions
│       └── tools/               # Tool registry and demo tools
│           ├── getCurrentDatetime.ts
│           ├── index.ts
│           ├── registry.ts
│           └── renameConversation.ts
├── specs/                       # Feature specifications, plans, and task breakdowns
└── tests/                       # Vitest test suites
```

## Security & Privacy Guarantees

- **Stateless Proxy**: The server never stores, databases, or logs API keys or conversation contents.
- **Zero Third-Party Tracking**: No external analytics, trackers, or foreign scripts are loaded on the client.
- **Content Security Policy (CSP)**: Strict CSP and security headers configured in `next.config.js`.
- **Markdown Sanitization**: Raw HTML strings inside messages (e.g., `<script>`, `<img onerror=...>`) are rendered purely as text and never executed.
