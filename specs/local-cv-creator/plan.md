# local-cv-creator: technical plan

## Choices

- Where it lives: a client-only page `/cv` in the same Next.js app, with no API route. This makes AC-12 true by construction and lets the page work without an OpenRouter key.
- Data model: one JSON profile with a `schemaVersion`, sections and entries. "Personal information" is a fixed section; other sections are a list of typed sections (built-in types and custom ones), each with entries. Every section, entry and field has a stable id, and fields carry a `private` flag. One shared zod schema validates the editor, storage and imports, so there is one definition of a valid profile.
- Storage: localStorage behind a small `profileStore` following the `chat-ui` storage pattern (an interface kept apart from its implementation). A profile is a few kilobytes, so the 5 MB limit is not a concern here, but chat data shares it.
- Editor: React forms with a reducer, autosave after a short pause, and "move up" and "move down" buttons for reordering. Buttons work with the keyboard and with screen readers, and drag and drop can be added later.
- Preview: a React component with Tailwind classes in an A4-proportioned layout, modelled on the Europass section structure and with no Europass logo or branding. User text is rendered as text nodes, never as HTML.
- PDF: the browser print dialog with a print stylesheet that hides the editor. It needs no dependency, keeps text selectable and handles Ukrainian letters with system fonts. The trade-off is that the browser adds its own margins and headers unless the user turns them off.
- Fonts: the system font stack or fonts served by our own site. Nothing is loaded from third-party hosts, which also keeps the CSP strict.
- Privacy marks: a `private` flag on sections and fields. Personal information fields start as private.
- Redaction: pure functions `redactProfile(profile)` and `restorePlaceholders(text, mapping)`. Redaction collects the private values, gives each distinct value one placeholder, and replaces the values in every field and free text. Matching uses Unicode-aware boundaries (letters and digits on either side block a match) and ignores case, because `\b` does not work for Ukrainian letters. The mapping stays in browser memory and is never stored or sent.
- JSON export and import: a downloaded file made from a Blob, and import through `FileReader`, with a size limit and schema validation. Unknown keys are dropped and keys such as `__proto__` are ignored.
- Tests: Vitest for schema, store, redaction and import; a manual checklist for the editor, the print output and accessibility.

## Components and files

```
app/
  page.tsx                     # edit: one link to /cv (the file belongs to chat-ui)
  cv/page.tsx                  # the CV page (client-only)
src/
  components/cv/
    CvWorkspace.tsx            # layout: editor and preview side by side, tabs on phones
    CvEditor.tsx               # list of sections, add and remove sections
    PersonalInfoForm.tsx       # the mandatory section
    SectionEditor.tsx          # one section: title, entries, move up/down
    EntryEditor.tsx            # one entry: fields by section type
    PrivacyToggle.tsx          # lock icon and "Private" label for a section or field
    AiViewPanel.tsx            # "What the AI sees"
    CvPreview.tsx              # Europass-style preview
    ImportExportMenu.tsx       # export and import JSON, print
    DeleteProfileDialog.tsx    # confirmation
  hooks/
    useProfile.ts              # state, autosave, actions
  lib/cv/
    schema.ts                  # zod schema and types, schemaVersion
    defaults.ts                # empty profile and built-in section types
    profileStore.ts            # load, save, delete in browser storage
    redact.ts                  # redactProfile, restorePlaceholders
    exportImport.ts            # JSON export and validated import
  styles/
    cv-print.css               # print stylesheet
tests/cv/
  schema.test.ts
  profileStore.test.ts
  redact.test.ts
  exportImport.test.ts
```

## Data flow

1. The user opens `/cv`. `useProfile` asks `profileStore` for the saved profile. If there is none, it starts from `defaults.ts`; if the stored data is corrupted, it offers to start a new profile.
2. The user types in `PersonalInfoForm` or `EntryEditor`. `useProfile` updates the state through the reducer and validates it against `schema.ts`.
3. After a short pause, `profileStore` saves the profile in browser storage. Nothing is sent over the network.
4. `CvPreview` renders the current state as text, in the user's order, and hides empty sections and entries.
5. When the user marks a section or a field private, `PrivacyToggle` sets the flag in the state, which is saved like any other change.
6. `AiViewPanel` calls `redactProfile` with the current state and shows the result. The mapping from placeholders to real values stays in memory.
7. Print: the user presses "Print / Save as PDF", the browser print dialog opens, and `cv-print.css` hides everything except the preview. The output has the real values.
8. Export: after a warning, `exportImport` serializes the profile with its `schemaVersion` and starts a file download.
9. Import: `exportImport` reads the chosen file, rejects it if it is larger than 1 MB or does not pass `schema.ts`, and otherwise asks for confirmation before `useProfile` replaces the current profile.
10. Delete: after confirmation, `profileStore` removes the profile and `useProfile` resets the state.
11. Later features call `redactProfile` before anything leaves the browser and `restorePlaceholders` when the answer comes back.

## Agent task and tools

- Agent task: not used in this feature.
- Tools: none. `redactProfile` and `restorePlaceholders` are the contract that `rag`, `tools` and `agent` use later, so their inputs and outputs are kept simple and are covered by tests.

## Existing constraints

- The project skeleton, Tailwind setup and security headers come from `chat-ui` task T1, so this feature starts after it.
- `app/page.tsx` belongs to `chat-ui` and is edited by `agent`. This feature adds only one link to `/cv` there, and the edit is agreed with their owners.
- The page must not call a server route, and the CSP must stay strict, with no third-party scripts, fonts or images.
- Chat data and the profile share the browser's localStorage limit.
- Print output differs a little between browsers: margins, headers and page breaks need a manual check in Chrome and Firefox.
- Only free libraries are used. The shared schema needs one validation library (zod).
- No Europass logo, name as a brand, or claim of official compatibility.

## Risks and re-planning

- Open risk: print-to-PDF looks different in different browsers. Mitigation: a print stylesheet and a manual check in Chrome and Firefox. Fallback: a PDF library with an embedded font that has Ukrainian letters.
- Open risk: the user forgets to mark something private. Mitigation: personal information is private by default and the AI view shows what would be sent. A later check for obvious patterns, such as emails and phone numbers in free text, would warn the user.
- Open risk: a short private value matches inside other words, or a private value is written in a different form (a nickname, an abbreviation) and is not matched. Mitigation: whole-word matching with tests, and a note in the UI that only values the user marked are replaced.
- Open risk: a user pastes text with HTML or script into a field, or imports a crafted file. Mitigation: text nodes only, schema validation, size limit, ignored unsafe keys; tested in the verification task.
- Assumption that would require re-planning: one profile per browser. Several CV versions change the schema and the store.
- Assumption that would require re-planning: Europass-style means the section structure and the look, not file compatibility. If Europass import or export is required, the schema and the import code change.
- Assumption that would require re-planning: localStorage is large enough for chat data and the profile together. If not, both move to IndexedDB.
- Assumption that would require re-planning: the same placeholder scheme works for chat and vacancy text. If those texts need another scheme, `redact.ts` changes.
