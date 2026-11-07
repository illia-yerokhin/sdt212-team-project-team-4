# skills: technical plan

> Status: placeholder. To be refined before work starts.

## Choices

- Skills are plain Markdown files with a small front matter, bundled with the app. Nothing is loaded from outside the repository.
- A loader parses the front matter at build time and exposes the list (name, description) and a lookup by name.
- The agent reaches skills through one `read` tool, `load_skill`, registered in the `agent` registry. The tool runs in the browser or on the server, whichever has the bundled data more simply (decided at the start; see the spec).
- The system prompt gets one extra block that lists skill names and descriptions, built from the loader.

## Components and files

```
skills/
  interview-answer-structure/SKILL.md   # the example skill
src/lib/skills/
  loader.ts                             # parse front matter, list, get by name
src/lib/tools/
  loadSkill.ts                          # read tool
tests/
  skillsLoader.test.ts
```

## Data flow

The system prompt lists the skills. For a matching request the model calls `load_skill` with a name. The tool returns the body from the loader. The model follows it in its answer.

## Agent task and tools

- Agent task: pick a skill that fits the request, load it and follow its instructions.
- Tools: `load_skill` (read): returns the body of a bundled skill, or an error result.

## Existing constraints

- Needs the registry from `agent` and a change to `systemPrompt.ts` to add the skill list.
- Skill bodies cost tokens when loaded, so they should stay short.

## Risks and re-planning

- Open risk: models may not load a skill when it fits, or load it when it does not. Check on the default models.
- Assumption that would require re-planning: bundled files are enough. If users must add skills, loading and trust rules change completely.
