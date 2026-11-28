# DOU RAG: implementation tasks

> Status: all tasks done (Andrii Moroz, `1857f5d`, PR #12). Results per criterion: [checklist.md](checklist.md).

Owner: Andrii Moroz. Replaces the earlier saved-vacancy-only proposal in `specs/rag/tasks.md`.

- [x] D1: bounded RSS download and source parsing; serves AC 1–2. Checks: tests/dou.test.ts.
- [x] D2: validated local snapshots, upsert/delete and live index; serves AC 3. Checks: tests/vacancyRag.test.ts.
- [x] D3: local BM25 retrieval and source metadata or not_found; serves AC 4. Checks: tests/vacancyRag.test.ts.
- [x] D4: jobs UI, read/write tools and General-chat integration; serves AC 1, 5–6. Checks: tests/agentResponder.test.ts, tests/chatRoute.test.ts, tests/vacancySources.test.ts.
- [x] D5: integrate with Context, quiz, MCP and guardrails; serves AC 5–6. Checks: tests/agentResponderContext.test.ts and the full regression suite.

Production UI verification: five real Python vacancies imported automatically; Docker retrieval returned a source-linked passage. Model-generated answers were not evaluated without a user's OpenRouter key. See checklist.md for the integration evidence.
