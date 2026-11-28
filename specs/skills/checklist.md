# Career skills: verification checklist

Feature owner (author): Andrii Moroz · Co-authors: none · Reviewed by: Andrii Moroz, with AI assistance (PR #12, 2026-11-15)

Checked on `03735b6` (2026-11-28). Task IDs refer to [tasks.md](tasks.md); criteria are numbered as in [spec.md](spec.md).

| Criterion | Tasks | Status | Evidence |
| --- | --- | --- | --- |
| AC-1: Two bundled skills with name, description and English instructions | S1, S8 | PASS | `tests/skills.test.ts` "bundles the current SKILL.md files exactly"; `skills/cv-vacancy-match/` and `skills/interview-preparation/`. |
| AC-2: General prompts list metadata only; a selected skill loads its canonical body on the server, also for models without tools | S2, S8 | PASS | `tests/skills.test.ts` "keeps bodies out of the general prompt and activates the canonical selected body"; `tests/chatRoute.test.ts` "activates the bundled CV skill for models without tools…". |
| AC-3: `load_skill` is read-only, server-owned, bundle-only; no scripts or remote skills | S2, S8 | PASS | `tests/skills.test.ts` "exposes a read-only server-owned loader without profile access", "rejects malformed metadata…"; `tests/chatRoute.test.ts` "keeps load_skill server-owned…". |
| AC-4: Skill and vacancy selectors, readiness, preview, start/restart; labels and source cards on answers | S5, S7 | PASS | Browser run in `../dou-rag/checklist.md` and `Evidence/career-skills-integration.jpg`; `tests/vacancySources.test.ts` "renders comparison requirements as an actual table with the active skill label". |
| AC-5: Comparison gets the full vacancy and validated CV evidence; empty CVs are not negative matches; no percentages, invented experience or guarantees | S1, S3, S4 | PASS (inputs and instructions), NOT RUN (models) | `tests/careerContext.test.ts` "treats a private summary and contacts-only profile as missing evidence", "requires an explicit existing vacancy and a readable CV…"; the prohibitions are in `skills/cv-vacancy-match/SKILL.md`. Whether real models follow them is not evaluated with real models: the Milestone 2 task suite (`evals/task/`) covers tool selection only. |
| AC-6: Interview runs without a CV, CV is opt-in; one question at a time, feedback, STAR, finish summary | S1, S5 | PASS (inputs and instructions), NOT RUN (models) | `tests/careerContext.test.ts` "can prepare interview practice without ever loading the CV"; `tests/chatRoute.test.ts` "activates interview practice without a CV…"; the rules are in `skills/interview-preparation/SKILL.md`. Model compliance is not evaluated with real models: the Milestone 2 task suite (`evals/task/`) covers tool selection only. |
| AC-7: Contacts and private data omitted; raw profile and mapping never sent; preview of shared evidence | S3, S5 | PASS | `tests/careerContext.test.ts` "omits contacts, private fields and whole private sections, including repeated values"; preview shown in the browser run. |
| AC-8: Only bundled instructions become system text; vacancy and CV stay untrusted data; no unrelated MCP or write tools during a skill | S4, S6 | PASS | `tests/chatRoute.test.ts` "rejects unknown skill names, injected instruction fields…", "activates interview practice without a CV and skips unrelated MCP discovery"; `tests/agentResponderContext.test.ts` "isolates career tasks… refuses hallucinated access/write tools". |
| AC-9: History isolated by skill, vacancy, session and input revision | S6 | PASS | `tests/careerContext.test.ts` "separates sessions after profile changes, vacancy refresh, mode changes and restarts"; `tests/agentResponder.test.ts` "continues the same interview using previous answers but omits skill messages in general chat". |
| AC-10: Explicit limits (12,000-character vacancy, 150 fields / 10,000 characters of CV), no silent truncation | S3, S4, S9 | PASS | `tests/careerContext.test.ts` "rejects malformed privacy flags and oversized contexts instead of leaking or truncating"; limits documented in README. |

## Authors and review

- Feature owner (author): Andrii Moroz.
- Co-authors: none.
- Review: the author reviewed the feature with AI assistance before merging PR #12 (2026-11-15).
- Statuses and evidence were re-checked with an AI assistant (Claude Code) on 2026-11-28.
