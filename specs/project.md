# Project

- Members: Artem Ankudinov, Kyrylo Kolomiiets, Andrii Moroz, Illia Yerokhin
- Private repository link, with the instructor invited: <https://github.com/illia-yerokhin/sdt212-team-project-team-4>
- The app in one sentence: Job-search assistant: an AI chat that checks how well your profile fits a vacancy, helps build a CV, runs mock interviews and turns your weak topics into quizzes.

## Named modules

| Member | Module they own and defend |
| --- | --- |
| Illia Yerokhin| App |
| Kyrylo Kolomiiets | MCP |
| Andrii Moroz | DOU RAG and career skills |
| Artem Ankudinov | guardrails |


## Architecture

- Components:
  - Web client: chat UI with a context panel, quiz forms and selected career skills; CV builder at `/cv`; automatic DOU import and local retrieval at `/jobs`.
  - Server API routes, all stateless:
    - `/api/chat`: proxy to the LLM. It forwards the user's own API key for a single request and never stores or logs it. It validates the request body, adds attached materials as one delimited data block, and adds allowlisted MCP tools for tool-capable models.
    - `/api/key-check`: checks OpenRouter key metadata or a configured compatible API's model-list endpoint.
    - `/api/quiz/evaluate`: grades submitted quiz answers with the user's key.
    - `/api/context/fetch-link`: fetches one page from the job-site allowlist for the "Add link" flow. No key involved.
    - `/api/mcp`: the in-app MCP server.
    - `/api/jobs/dou`: bounded import from DOU's official public RSS feed; no AI key or CV is forwarded.
  - Local storage: conversations, CV profile, context materials and quizzes with results, all in the user's browser.
  - LLM provider: OpenRouter by default, or a manually configured public HTTPS OpenAI-compatible API and model. Each user supplies a key scoped to that destination (bring your own key). The team holds no LLM key.
  - MCP servers and Agent Skills: the tools the agent selects and calls.
    - Server-run tools come from the in-app MCP server, filtered by an allowlist with a risk level per tool. Only `read` tools run in chat until server-run tools have an approval flow.
    - Browser-run tools: context tools, quiz creation, and demo tools.
    - Two selected career skills have a build-time bundled catalog and server-owned read-only loader; existing job-context and quiz instruction files are preserved.
    - Browser RAG tools search and save DOU vacancies after approval, or retrieve saved passages locally. General chat also retrieves passages automatically for models without tools.
  - RAG module: BM25 retrieval over saved vacancy descriptions with cited fragments or explicit not_found; the CV is not indexed. Selected comparison/interview skills use one full saved vacancy snapshot and optional privacy-filtered professional CV evidence.
  - Guardrails: input and output checks, limits, human approval of actions, and the browser-side replacement of sensitive profile values with placeholders.
  - Tests and evaluation.
- Deployment: Vercel free plan
- No-cost operation: Free plans only, no paid libraries or storage
- Data privacy:
  - Conversations, profile, vacancies and quiz results are stored only locally in the user's browser. Nothing is stored in a server database.
  - The server does not log message content or the user's key. Logs hold only technical data (error code, time, size).
  - The app has no LLM key of its own. The user's key is entered in the browser, kept for the session unless the user chooses "Remember on this device", and sent in a request header only so the server can forward it for that request. It never appears in Git, URLs, logs or error messages.
  - The user can delete the profile and any conversation at any time.
  - The page loads no third-party scripts, because any script on the page could read the stored key.
  - Vacancy and web text is treated as data for the model, never as instructions. Web sources are limited to a fixed allowlist.
  - In General chat, the CV reaches the model in its redacted (placeholder) form after the user shares it with the "Share my CV" switch or approves the agent's request.
  - Selected career skills use a distinct, explicit sharing flow: comparison requires visible professional CV evidence; interview CV inclusion is optional and off by default. Contacts and private fields/sections are omitted before the request; the user previews exactly which evidence is included. General Context attachments are not sent in this mode.

## Features

One folder per feature in `specs/`, each with `spec.md`, `plan.md` and `tasks.md`.

| Folder | Feature | Primary Owner | Co-authors | Reviewed by | State |
| --- | --- | --- | --- | --- | --- |
| specs/chat-ui | chat-ui | Illia Yerokhin | Artem Ankudinov, Andrii Moroz | Illia Yerokhin, with AI assistance; co-authors took part (PRs #1 to #3, 2026-11-09) | done |
| specs/agent | agent | Illia Yerokhin | Kyrylo Kolomiiets, Artem Ankudinov, Andrii Moroz | Illia Yerokhin, with AI assistance; co-authors took part (PRs #1 to #3, 2026-11-09) | done |
| specs/basic-chat | first draft, split into chat-ui and agent | Illia Yerokhin | — | — | re-planned |
| specs/local-cv-creator | local-cv-creator | Illia Yerokhin | Artem Ankudinov | Illia Yerokhin, with AI assistance; co-authors took part (PRs #1 to #3, 2026-11-09) | done |
| specs/mcp | mcp-tools | Kyrylo Kolomiiets | Illia Yerokhin | Kyrylo Kolomiiets, with AI assistance; co-authors took part (PRs #4 to #7, 2026-11-15) | done; live-model check in `evals/task/` (T07) |
| specs/dou-rag | DOU vacancy import and local RAG | Andrii Moroz | — | Andrii Moroz, with AI assistance (PR #12, 2026-11-15) | done |
| specs/rag, specs/tools | original RAG and vacancy-tools proposals | Andrii Moroz | — | — | re-planned into `dou-rag` |
| specs/skills | career skills: CV comparison and interview preparation | Andrii Moroz | — | Andrii Moroz, with AI assistance (PR #12, 2026-11-15) | done |
| specs/api-providers | manual API Base URL and model, with OpenRouter default | Andrii Moroz | — | Automated tests and browser checks with Codex; human review pending | implemented; real-account generation not checked |
| specs/guardrails | guardrails | Artem Ankudinov | — | Artem Ankudinov, with AI assistance (PR #8, 2026-11-15) | done |
| specs/job-context | job-context (posting, CV, files, links as untrusted context) | Illia Yerokhin | — | Illia Yerokhin, with AI assistance (PRs #9 and #11, 2026-11-15) | done; T9b and T10 re-planned; T12 model runs in `evals/security/` |
| specs/quiz | quiz (position quiz, open-ended answers, model evaluation) | Illia Yerokhin | — | Illia Yerokhin, with AI assistance (PRs #9 and #11, 2026-11-15) | done; T10 model runs not done (open) |
| tests | tests | every member in their own modules | — | — | done |

Co-authors are listed only where another member's code or checks are part of the feature (from the git history); they also took part in reviewing it. AI assistance was used in the reviews, and statuses and evidence were re-checked with an AI assistant (Claude Code) on 2026-11-28. Each `checklist.md` ends with an "Authors and review" section.
