# Career skills: technical plan

- Parse repo-authored Markdown at build time with scripts/build-skills.mjs; bundle only the catalog into the app. Validate names and bounded bodies. No runtime path lookup or execution.
- src/lib/skills/catalog.ts exposes metadata and name lookup; loadSkill.ts defines the server-owned read tool. The server builds the canonical active system prompt.
- profileContext.ts validates the stored draft, applies privacy filtering/minimization, masks known private values, and creates professional evidence references. clientContext.ts reads only the selected local vacancy and, when selected, the saved CV.
- context.ts validates wire data and derives session/revision stamps. Raw CV objects, mappings and browser-supplied instruction fields are not accepted as skill inputs.
- CareerSkillControls presents mode/target selection, optional interview CV sharing, exact input preview and start/restart controls. ChatWindow persists choices and filters history by context. agentResponder sends the prepared task and emits its selected source.
- /api/chat validates the task, appends canonical bundled instructions, supplies the snapshot/evidence as untrusted reference data, and omits unrelated tools. The client also refuses unexpected access/write calls. General chat retains its Context, quiz, MCP and guardrail paths alongside automatic RAG. General Context attachments are not sent in selected career mode.
- Comparison output uses GFM Markdown tables, skill labels and verified vacancy source cards.

No new server database, model credentials, downloaded skill, or external service is introduced. The existing browser CV store and vacancy store remain authoritative for local inputs.
