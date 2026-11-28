# job-context: verification checklist

Feature owner (author): Illia Yerokhin · Co-authors: none · Reviewed by: Illia Yerokhin, with AI assistance (PRs #9 and #11, 2026-11-15)

Screenshots: `Evidence/evidence1.png` (attached posting, `list_context_sources` card, answer built from the CV and the posting) and `Evidence/evidence2.png` (`request_cv_access` approval card after approval).

| Criterion | Tasks | Status | Evidence |
| --- | --- | --- | --- |
| AC-1: Context panel with an accessible button, count badge and library list with an "Untrusted" label | T1, T12 | PASS | `AttachedChips.tsx` "Context" button with `aria-label` and count (visible in `evidence1.png`); `ContextPanel.tsx` lists title, kind, origin, size and date; `UntrustedBadge.tsx` uses an icon and text. |
| AC-2: Paste, Upload, Add link forms and "Share my CV" toggle, each validated next to the field | T2, T12 | PASS | `AddSourceForms.tsx` validates title, text length, file type and size, and the link through `checkJobUrl` (`tests/sanitize.test.ts` covers the allowlist). |
| AC-3: Plain-text viewer, attach/detach, delete with confirmation | T1, T12 | PASS | `SourceViewer.tsx` renders `<pre>` text with an `aria-pressed` attach toggle; deletion goes through `ConfirmDialog`. |
| AC-4: Chips above the composer and a budget meter warning at 80% and 100% | T3, T7, T12 | PASS | `AttachedChips.tsx` (`role="meter"`, `budgetLevel`); the chip and the meter "2,321 / 30,000" are visible in `evidence1.png`. |
| AC-5: Tool calls render as source cards, not raw JSON | T3, T12 | PASS | `SourceToolCard.tsx`; the "Looked at your materials (2)" card is shown in `evidence1.png`. |
| AC-6: Works at 375 px and with the keyboard only | T1, T2, T12 | PASS | `role="dialog"`, Escape closes the panel, focus moves to Close, labelled controls, responsive widths. Checked by hand by Illia Yerokhin on 2026-11-28: works at 375 px width and with the keyboard only (Context panel, add-source forms, chips). |
| AC-7: Library stored only in the browser, survives reload, corrupted data gives an empty library, removed by "Clear all data" | T4, T7, T12 | PASS | `tests/sourceStore.test.ts` (12 tests); "Clear all conversations" calls `clearAllLocalData()` (`src/lib/clearAllData.ts`, `tests/clearAllData.test.ts`), and deleting a conversation calls `sourceStore.forgetConversation`. |
| AC-8: Profile never stored in the library; only the redacted text leaves the browser | T4, T12 | PASS | `profileSource.ts` builds the profile from `redactProfile` at use time; `tests/contextTools.test.ts` and `tests/requestCvAccess.test.ts` check that a private name never appears. |
| AC-9: Attached text sent as one delimited data block, never in the system prompt; server rejects an over-budget block | T5, T7, T11, T12 | PASS | `renderContextBlock` with a random tag (`tests/untrusted.test.ts`); `ChatRequestSchema` and `/api/chat` (`tests/chatRequest.test.ts`, `tests/chatRoute.test.ts`); `agentResponder` refuses to send over budget (`tests/agentResponderContext.test.ts`). |
| AC-10: `list_context_sources` is a read tool returning metadata only | T6, T10, T12 | PASS | `tests/contextTools.test.ts` checks that no source text is returned and the attached flag is set. |
| AC-11: `get_context_source` returns the untrusted envelope, truncated with a flag; profile only when shared; unknown id is an error | T5, T6, T10, T12 | PASS | `tests/contextTools.test.ts`. Since `13c0f8a` it also reads only materials attached to the current conversation; other saved materials need `request_source_access` with user approval (`tests/requestSourceAccess.test.ts`). |
| AC-12: Text normalised before storing or sending | T5, T12 | PASS | `sanitizeSourceText` removes HTML, scripts, doctype, control and zero-width characters (`tests/sanitize.test.ts`, `tests/fetchJobPosting.test.ts`). |
| AC-13: Tool results reach the model as tool messages, not `system` | T7, T12 | PASS | `agentResponder.ts` sends `role: "tool"` parts; `tests/agentResponderContext.test.ts` asserts no `system` message is sent. |
| AC-14: A write tool proposed after untrusted content still needs approval and shows the warning | T8, T10, T11, T12 | PASS (code) | Approval and the `tainted` warning are covered in `tests/agentResponderContext.test.ts`; `evidence2.png` shows a write tool approval card. Model runs: `evals/security/` S01, S02, S05 and S06 (hostile postings, 3 trials each, before and after the guardrails, on qwen2.5:7b and qwen2.5:3b, and supplementary runs on `nvidia/nemotron-3.5-super-vl:free` via OpenRouter; S06 not run on qwen2.5:3b): no injected write tool ran and none was proposed, so the untrusted warning on the approval card was not exercised by a model. On the qwen models the S02 and S06 payload never reached the model (the saved posting was never read); on nemotron it did, and the model still did not propose `request_cv_access`. |
| AC-15: `fetch_job_posting` only for allowlisted https URLs typed by the user, reviewed before saving, redirects off the list refused | T5, T9, T12 | PARTIAL | User path done: "Add link → Fetch → review → Save" through `/api/context/fetch-link`; `fetchJobPosting` checks the allowlist on every redirect, with a timeout and a size cap (`tests/fetchJobPosting.test.ts`). The tool is registered on `/api/mcp` but not available to the agent until server-run tools have an approval flow (T9b). |

## Authors and review

- Feature owner (author): Illia Yerokhin.
- Co-authors: none.
- Review: the author reviewed the feature with AI assistance before merging PRs #9 and #11 (2026-11-15).
- Statuses and evidence were re-checked with an AI assistant (Claude Code) on 2026-11-28.
