# <Feature name>: tasks

Copy the entry below for each task.

### T1: <Task name>

- Task: <One reviewable change.>
- Serves: <Acceptance criterion IDs.>
- Owner: <member>
- After: <Task IDs, or none.>
- Files in scope: <Exact file paths.>
- Check: <Command or observation, with the expected result.>
- Status: <planned | done | failed | re-planned>. <Evidence: test, commit or checklist row; for re-planned, where the work went.>

## Layers

- Layer 1: <Task IDs.>
- Layer 2: <Task IDs.>
- Can run in parallel: <Task IDs, and why.>

## Working rules

- One branch per task: `feature/<feature>-T<number>`, merged through a pull request with a reviewer.
- Work only in the files listed in your task's "Files in scope". If you need to touch someone else's file, agree on it in the team chat first.
- A task is done when its check passes, not when the code is written. Update its Status line in the same pull request.
- Never paste a real API key into the repository, issues, pull requests or chat screenshots. Use a throwaway key for testing and revoke it afterwards.