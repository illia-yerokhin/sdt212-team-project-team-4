# local-cv-creator: tasks

> Status: all tasks done (Illia Yerokhin, `5ea334b`). Verification recorded in `checklist.md` by Artem Ankudinov (`fdb14e8`).

Owners are the module owners from `project.md` (App, MCP, RAG, guardrails); replace with names. The feature belongs to the App module. The profile model is built by RAG and the redaction by guardrails, as agreed in `project.md`.

### T1: Profile schema and defaults

- Task: Define the profile schema (sections, entries, `private` flags, `schemaVersion`) with length limits, and the empty default profile and built-in section types.
- Serves: AC-2, AC-3, AC-10
- Owner: RAG
- After: `chat-ui` T1
- Files in scope: `src/lib/cv/schema.ts`, `src/lib/cv/defaults.ts`, `tests/cv/schema.test.ts`
- Check: `npm test` is green: a sample profile passes; a profile without a full name fails; an unknown section type fails; every section, entry and field has an id; `schemaVersion` is present; over-long strings are rejected.
- Status: done. see `checklist.md` AC-2, AC-3, AC-10 (PASS); `npm test` green.

### T2: Profile store

- Task: Implement load, save and delete of the profile in browser storage, with safe handling of corrupted data.
- Serves: AC-4, AC-11, AC-12
- Owner: RAG
- After: T1
- Files in scope: `src/lib/cv/profileStore.ts`, `tests/cv/profileStore.test.ts`
- Check: `npm test` is green: save then load returns the same profile; delete removes it; corrupted JSON returns a "corrupted" result instead of throwing; blocked storage does not crash; a spy on `fetch` shows no network call.
- Status: done. see `checklist.md` AC-4, AC-11, AC-12 (PASS); `npm test` green.

### T3: Redaction and restore

- Task: Implement `redactProfile` and `restorePlaceholders` with the placeholder scheme, and tests that prove only marked fields are replaced.
- Serves: AC-7, AC-8, AC-9
- Owner: guardrails
- After: T1
- Files in scope: `src/lib/cv/redact.ts`, `tests/cv/redact.test.ts`
- Check: `npm test` is green: a private field and a private section are replaced; placeholders identify their field (for example, `{start_date_1}` and `{end_date_1}`), and fields in custom sections include the section name; the same value gets the same placeholder in marked fields; matching text in other fields and descriptions stays unchanged; output is deterministic; restoring the redacted profile returns the original values; unknown placeholders are left untouched.
- Status: done. see `checklist.md` AC-7, AC-8, AC-9 (PASS); `npm test` green.

### T4: Profile state hook

- Task: Build the hook that holds the profile, validates changes, autosaves and exposes the actions (add, edit, delete, reorder, rename, mark private, reset).
- Serves: AC-2, AC-3, AC-4
- Owner: App
- After: T1, T2
- Files in scope: `src/hooks/useProfile.ts`
- Check: with a small test page or unit test: adding, removing, renaming and reordering sections and entries update the state; the full-name error appears when the name is empty; a reload restores the profile; a corrupted store leads to the "start a new profile" offer.
- Status: done. see `checklist.md` AC-2, AC-3, AC-4 (PASS); `npm test` green.

### T5: Editor forms

- Task: Build the editor: personal information form, section and entry editors, add and remove sections, move up and down.
- Serves: AC-2, AC-3, AC-13
- Owner: App
- After: T4
- Files in scope: `src/components/cv/CvEditor.tsx`, `src/components/cv/PersonalInfoForm.tsx`, `src/components/cv/SectionEditor.tsx`, `src/components/cv/EntryEditor.tsx`
- Check: manual checklist: the empty name shows an error; optional and custom sections can be added, renamed and removed; entries can be added, edited, deleted and reordered with the buttons; every field has a label; everything works with the keyboard only.
- Status: done. see `checklist.md` AC-2, AC-3, AC-13 (PASS); `npm test` green.

### T6: Privacy marks and AI view

- Task: Build the privacy toggles and the "What the AI sees" panel on top of `redactProfile`.
- Serves: AC-7, AC-8, AC-14
- Owner: App (reviewer: guardrails)
- After: T3, T5
- Files in scope: `src/components/cv/PrivacyToggle.tsx`, `src/components/cv/AiViewPanel.tsx`
- Check: manual checklist: personal information fields start as private; marking a field or a section changes the panel at once; marked items show a lock icon and the text "Private"; only marked fields are replaced in the panel, and matching text in other fields stays unchanged; the notice that marks do not change the exported CV is visible.
- Status: done. see `checklist.md` AC-7, AC-8, AC-14 (PASS); `npm test` green.

### T7: CV preview and print styles

- Task: Build the Europass-style preview and the print stylesheet.
- Serves: AC-5, AC-6
- Owner: App
- After: T4
- Files in scope: `src/components/cv/CvPreview.tsx`, `src/styles/cv-print.css`
- Check: the preview updates as you type, follows the user's order and hides empty sections and entries; entries with only dates or a location remain visible; text such as `<script>alert(1)</script>` is shown as text; printing to PDF in Chrome and Firefox gives A4 pages with selectable text, correct Ukrainian letters, the editor hidden, entries not split where avoidable, and real values even when fields are marked private.
- Status: done. see `checklist.md` AC-5, AC-6 (PASS); `npm test` green.

### T8: JSON export, import and delete

- Task: Implement export and import of the profile as JSON, and the delete dialog.
- Serves: AC-10, AC-11
- Owner: App
- After: T2, T5
- Files in scope: `src/lib/cv/exportImport.ts`, `src/components/cv/ImportExportMenu.tsx`, `src/components/cv/DeleteProfileDialog.tsx`, `tests/cv/exportImport.test.ts`
- Check: `npm test` is green: export then import gives an equal profile; a file larger than 1 MB, a file that is not JSON, a file that fails the schema and a file with a `__proto__` key are rejected or cleaned. Manual: export shows the warning; import asks for confirmation before replacing a profile; delete asks for confirmation and empties the editor.
- Status: done. see `checklist.md` AC-10, AC-11 (PASS); `npm test` green.

### T9: Page assembly

- Task: Assemble the CV page: workspace layout, tabs on phones, notices, and the no-key, no-network guarantees.
- Serves: AC-1, AC-12, AC-13, AC-14
- Owner: App
- After: T5, T6, T7, T8
- Files in scope: `app/cv/page.tsx`, `src/components/cv/CvWorkspace.tsx`, `app/page.tsx` (one link to `/cv`; agree the edit with the `chat-ui` owner)
- Check: `/cv` works without an OpenRouter key; at 375 px width the editor and the preview switch with tabs; a keyboard-only run covers the editor, reordering, dialogs and print; after load, the browser network panel shows no request carrying profile data and no third-party host; the CSP reports no violation; the notice from AC-14 is visible; the chat page links to `/cv` and `/cv` links back to the chat.
- Status: done. see `checklist.md` AC-1, AC-12, AC-13, AC-14 (PASS); `npm test` green.

### T10: Verification against criteria

- Task: Check every acceptance criterion and record the result; defects become separate tasks.
- Serves: AC-1 to AC-14
- Owner: guardrails (reviewer: App)
- After: T9
- Files in scope: `specs/app/local-cv-creator/checklist.md` (results only; no code changes)
- Check: each of AC-1 to AC-14 is marked passed or failed with brief evidence. Also checked: text such as `<script>` and `<img onerror=...>` in every field appears as text in the preview and in the printed output; an imported file with a very long string or a `__proto__` key is rejected or cleaned; a search of the built files finds no third-party host; values in marked fields are replaced in the AI view while matching text in other fields remains unchanged.
- Status: done. AC-1 to AC-14 recorded as PASS in `checklist.md` by Artem Ankudinov (`fdb14e8`).

## Layers

- Layer 1: T1.
- Layer 2: T2, T3.
- Layer 3: T4.
- Layer 4: T5, T7.
- Layer 5: T6, T8.
- Layer 6: T9.
- Layer 7: T10.
- Can run in parallel: T2 and T3 (different files, both need only T1); T5 and T7 (different files, both need only T4); T6 and T8 (different files; T6 needs T3 and T5, T8 needs T2 and T5). T3 can also run while T4 and T5 are in progress, because it only needs the schema. T1 waits for the project skeleton from `chat-ui` T1; after that this feature does not depend on the rest of `chat-ui` or on `agent`, so it can run next to them.

If the team has three people, T3 and T10 (the guardrails tasks) are split between the MCP and RAG owners, as described in `project.md`.

## Working rules

- One branch per task: `feature/local-cv-creator-T<number>`, merged through a pull request with a reviewer.
- Work only in the files listed in your task's "Files in scope". If you need to touch someone else's file, agree on it in the team chat first.
- A task is done when its check passes, not when the code is written.
- Never paste real personal data or a real API key into the repository, issues, pull requests or chat screenshots. Use made-up profiles for tests.
