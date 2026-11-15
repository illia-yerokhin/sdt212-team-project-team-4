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
  - Web client: chat UI now; vacancy, profile, match report, CV, interview and quiz screens later.
  - Server API routes (`/api/chat`, `/api/key-check`): a stateless proxy to the LLM. It forwards the user's own API key for a single request and never stores or logs it.
  - Local storage: conversations, profile, vacancies and quiz results, all in the user's browser.
  - LLM provider: OpenRouter, used with each user's own API key (bring your own key). The team holds no LLM key.
  - MCP servers and Agent Skills: the tools the agent selects and calls (vacancy parsing, match, CV generation, interview evaluation, quiz creation). RAG is exposed to the agent through these tools.
  - RAG module: retrieval over the user's profile and vacancies, and over allowlisted preparation sources. It returns cited fragments, or says that nothing was found. The profile is a JSON document of sections that the user builds, with privacy marks on sections and fields (see Data privacy).
  - Guardrails: input and output checks, limits, human approval of actions, and the browser-side replacement of sensitive profile values with placeholders.
  - Tests and evaluation.
- Deployment: Vercel free plan
- No-cost operation: Fre plans only, no paid libraries or storage
- Data privacy:
  - Conversations, profile, vacancies and quiz results are stored only locally in the user's browser. Nothing is stored in a server database.
  - The server does not log message content or the user's key. Logs hold only technical data (error code, time, size).
  - The app has no LLM key of its own. The user's key is entered in the browser, kept for the session unless the user chooses "Remember on this device", and sent in a request header only so the server can forward it for that request. It never appears in Git, URLs, logs or error messages.
  - The user can delete the profile and any conversation at any time.
  - The page loads no third-party scripts, because any script on the page could read the stored key.
  - Vacancy and web text is treated as data for the model, never as instructions. Web sources are limited to a fixed allowlist.

## Features

One folder per feature, each with `spec.md`, `plan.md` and `tasks.md`. Rename `first-feature/` to your feature's name.

| Folder | Feature | Primary Owner | State |
| --- | --- | --- | --- |
| src, app | chat-ui | Illia Yerokhin | Initial implementation complete |
| app, src | agent | Illia Yerokhin | Initial implementation complete |
| src, app | local-cv-creator | Illia Yerokhin | Initial implementation complete |
| mcp | mcp-tools | Kyrylo Kolomiiets | planned |
| rag | rag-materials | Andrii Moroz | planned |
| guardrails | guardrail | Artem Ankudinov | planned |
| specs/job-context | job-context (gather posting, CV, files, links as untrusted context) | Illia Yerokhin | implemented and adapted to MCP (agent access to `fetch_job_posting` waits for server-run approval), not committed |
| specs/quiz | quiz (position quiz, open-ended answers, model evaluation) | Illia Yerokhin | implemented and adapted to MCP, not committed |
| tests| tests | every member in their own modules | planned ||
