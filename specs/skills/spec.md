# skills: specification

> Status: placeholder. This holds only the smallest slice that later Agent Skills work builds on. The owner refines it before work starts. Proposed owner: MCP module (to be confirmed).

## User goal

The agent can load a skill: a written set of instructions for one kind of task, kept as a `SKILL.md` file. In this slice there is one example skill, and the agent loads it when the user's request matches it. This proves the mechanism, so job-search skills (CV review, interview coaching) can be added later as files.

Prerequisite: `agent` is merged (tool registry).

## Scenarios

- Load. The user asks "Help me structure an answer to 'tell me about a time you failed'". The agent sees the skill's name and description, calls `load_skill`, reads the instructions and answers following them.
- Unknown. The model asks for a skill name that does not exist. The tool returns an error result and the agent continues without it.

## Acceptance criteria

- AC-1: Skills are folders `skills/<name>/SKILL.md` with a front matter (`name`, `description`) and a body of instructions. One example skill, `interview-answer-structure`, is included.
- AC-2: The system prompt lists only the names and descriptions of available skills, not their bodies.
- AC-3: `load_skill(name)` is a `read` tool. It returns the body of a skill from the bundled list, or an error result for an unknown name.
- AC-4: For a matching request the agent calls `load_skill` and its answer follows the loaded instructions. The call is visible in the chat.
- AC-5: Only skills bundled with the app can be loaded. A skill body is treated as instructions from the app's authors; user text and tool results are still treated as data.

## Non-goals

- Running scripts or code that belong to a skill.
- User-uploaded or downloaded skills, a skill marketplace.
- Skills that call MCP tools or other skills.
- The job-search skills themselves (added later as files).

## Action boundaries

- Always: load only skills from the bundled `skills/` folder.
- Ask first: nothing in this slice. Loading a skill reads bundled text and changes nothing.
- Never: load a skill from user input, a URL or a vacancy text.
- Never: execute code from a skill.

## Open questions

- Read the files at build time (import) or at run time? On Vercel serverless, build-time bundling is safer. Check at the start. Open.
- Does the skill list grow the system prompt too much once there are many skills? Fine for a handful. Open.
