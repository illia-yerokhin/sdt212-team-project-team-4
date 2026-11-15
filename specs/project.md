# Project

- Members: Artem Ankudinov, Kyrylo Kolomiiets, Andrii Moroz, Illia Yerokhin
- Private repository link, with the instructor invited: [<URL>](https://github.com/illia-yerokhin/sdt212-team-project-team-4)
- The app in one sentence: Job-search assistant: an AI chat that checks how well your profile fits a vacancy, helps build a CV, runs mock interviews and turns your weak topics into quizzes.

## Named modules

| Member | Module they own and defend |
| --- | --- |
| Illia Yerokhin| App |
| Kyrylo Kolomiiets | MCP |
| Andrii Moroz | RAG |
| Artem Ankudinov | guardrails |


## Architecture

- Components:
  - Web client: chat UI with a context panel (saved job postings, CV text, notes, files) and in-chat quiz forms; CV builder at `/cv`. Match report and interview screens later.
  - Server API routes, all stateless:
    - `/api/chat`: proxy to the LLM. It forwards the user's own API key for a single request and never stores or logs it. It validates the request body, adds attached materials as one delimited data block, and adds allowlisted MCP tools for tool-capable models.
    - `/api/key-check`: verifies a key against OpenRouter.
    - `/api/quiz/evaluate`: grades submitted quiz answers with the user's key.
    - `/api/context/fetch-link`: fetches one page from the job-site allowlist for the "Add link" flow. No key involved.
    - `/api/mcp`: the in-app MCP server.
  - Local storage: conversations, CV profile, context materials and quizzes with results, all in the user's browser.
  - LLM provider: OpenRouter, used with each user's own API key (bring your own key). The team holds no LLM key.
  - MCP servers and Agent Skills: the tools the agent selects and calls.
    - Server-run tools come from the in-app MCP server, filtered by an allowlist with a risk level per tool. Only `read` tools run in chat until server-run tools have an approval flow.
    - Browser-run tools: context tools, quiz creation, and demo tools.
    - Skill files are in `skills/`; there is no skill loader yet.
    - RAG will be exposed to the agent through these tools.
  - RAG module: retrieval over the user's profile and vacancies, and over allowlisted preparation sources. It returns cited fragments, or says that nothing was found. The profile is a JSON document of sections that the user builds, with privacy marks on sections and fields (see Data privacy).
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
  - The CV reaches the model only in its redacted (placeholder) form, and only after the user shares it: either with the "Share my CV" switch, or by approving the agent's request.

## Features

One folder per feature in `specs/`, each with `spec.md`, `plan.md` and `tasks.md`.

| Folder | Feature | Primary Owner | State |
| --- | --- | --- | --- |
| specs/chat-ui | chat-ui | Illia Yerokhin | done |
| specs/agent, specs/basic-chat | agent | Illia Yerokhin | done |
| specs/local-cv-creator | local-cv-creator | Illia Yerokhin | done |
| specs/mcp | mcp-tools | Kyrylo Kolomiiets | done |
| specs/rag | rag-materials | Andrii Moroz | planned |
| specs/guardrails | guardrail | Artem Ankudinov | done |
| specs/job-context | job-context (posting, CV, files, links as untrusted context) | Illia Yerokhin | done (agent access to `fetch_job_posting` waits for server-run approval) |
| specs/quiz | quiz (position quiz, open-ended answers, model evaluation) | Illia Yerokhin | done |
| tests | tests | every member in their own modules | done |
