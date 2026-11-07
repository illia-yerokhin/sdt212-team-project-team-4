# skills: tasks

> Status: placeholder. Owners are proposals. Task IDs are provisional.

### T1: Example skill

- Task: Write the example skill file.
- Serves: AC-1
- Owner: MCP
- After: none
- Files in scope: `skills/interview-answer-structure/SKILL.md`
- Check: the file has front matter with `name` and `description` and a short body with numbered steps for structuring an interview answer.

### T2: Skill loader

- Task: Parse front matter, list skills and look one up by name.
- Serves: AC-1, AC-2, AC-3
- Owner: MCP
- After: T1
- Files in scope: `src/lib/skills/loader.ts`, `tests/skillsLoader.test.ts`
- Check: `npm test` passes: the list has the example skill's name and description and no body; lookup by name returns the body; an unknown name returns an error result.

### T3: `load_skill` tool

- Task: Implement and register the read tool.
- Serves: AC-3, AC-5
- Owner: MCP
- After: T2
- Files in scope: `src/lib/tools/loadSkill.ts`
- Check: the tool is marked `read`; it returns the body for a known name and an error result for an unknown name or a path-like name such as `../x`.

### T4: Skill list in the system prompt and verification

- Task: Add the skill list to the system prompt, and check AC-1 to AC-5.
- Serves: AC-2, AC-4, AC-5
- Owner: guardrails (reviewer: MCP)
- After: T3
- Files in scope: `src/lib/systemPrompt.ts` (one added block; agree with the `agent` owner), `specs/skills/checklist.md`
- Check: the prompt lists names and descriptions only; the request "Help me structure an answer to 'tell me about a time you failed'" makes the agent call `load_skill` and answer following the steps; results recorded in the checklist.

## Layers

- Layer 1: T1.
- Layer 2: T2.
- Layer 3: T3.
- Layer 4: T4.
- Can run in parallel: none; each task needs the one before it.

## Working rules

- One branch per task: `feature/skills-T<number>`, merged through a pull request with a reviewer.
- Work only in the files listed in your task's "Files in scope". If you need to touch someone else's file, agree on it in the team chat first.
- A task is done when its check passes, not when the code is written.
- Never paste a real API key into the repository, issues, pull requests or chat screenshots.
