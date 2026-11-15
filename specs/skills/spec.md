# Career skills: specification

Status: implemented. This supersedes the earlier one-example-skill placeholder.

## User goals

- Compare a saved CV with one selected saved vacancy using requirement-by-requirement evidence.
- Prepare for that vacancy through a focused practice plan and an interactive mock interview.

## Acceptance criteria

1. Two bundled folders contain SKILL.md with name, description and English instructions: cv-vacancy-match and interview-preparation.
2. General system prompts list only metadata. Selecting a skill loads its canonical instruction body on the server for all supported chat models, including those without tool calling.
3. load_skill is a read-only server-owned tool over the bundled catalog. Unknown names and browser shadowing cannot load arbitrary files or instructions. No skill scripts or remote skills execute.
4. Chat exposes an explicit skill selector, vacancy selector, readiness feedback, input preview, and start/restart controls. Choices persist per conversation. Active answers carry a skill label and vacancy source cards.
5. Comparison receives the complete selected saved description and validated professional CV evidence with reference IDs. Empty or private-only CVs are not treated as negative matches. Match percentages, invented experience and guaranteed outcomes are prohibited by the skill.
6. Interview preparation can run without a CV. CV inclusion is opt-in for interview mode. The instructions require one question at a time, answer feedback, STAR coaching, and a finish-summary behavior.
7. Contact fields, private fields and private sections are omitted before the request. Known repeated private values are masked in visible evidence. The raw profile and redaction mapping are never included in the skill payload. A preview shows the evidence the user is about to share.
8. Only app-bundled instructions become system instructions. Vacancy and CV text remain untrusted user-reference data. Active tasks do not expose unrelated MCP/write tools; material search stays on the selected vacancy.
9. History is isolated by skill, vacancy, session and shared-input revisions. A changed or restarted context does not resend older skill messages. Normal chat and skill sessions do not automatically inherit each other's messages.
10. Limits remain explicit: full saved vacancy up to 12,000 characters; professional CV context up to 150 fields / 10,000 serialized characters; existing request/history limits still apply. No silent CV truncation.

## Non-goals

User-uploaded/remote skills, executing scripts from skills, CV editing tools, paid APIs beyond the user's existing model, guarantees of LLM compliance, arbitrary web research during the skill, automatic suitability scoring, or server-side CV persistence.

## Verification

Automated tests cover build-time parsing, bundle integrity, privacy cases, malformed and oversized inputs, canonical server instructions, shadowing, models without tools, selected source use, history isolation, continuity, and comparison-table rendering. Browser checks cover selection, readiness, CV preview, optional CV sharing, and persistence without sending paid model requests. Live model output quality requires a user-provided OpenRouter key.
