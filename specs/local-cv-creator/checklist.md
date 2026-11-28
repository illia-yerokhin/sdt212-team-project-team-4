# local-cv-creator: verification checklist

Feature owner (author): Illia Yerokhin · Co-authors: Artem Ankudinov · Reviewed by: Illia Yerokhin, with AI assistance; co-author Artem Ankudinov took part (PRs #1 to #3, 2026-11-09)

| Criterion | Tasks | Status | Evidence |
| --- | --- | --- | --- |
| AC-1: Works at `/cv` without OpenRouter key | T9, T10 | PASS | `app/cv/page.tsx` mounts `CvWorkspace` directly with no `ApiKeyGate`. |
| AC-2: Personal Info mandatory, full name required for print | T1, T4, T5, T10 | PASS | `PersonalInfoSchema` and `ImportExportMenu.tsx` disable print when full name is empty (`tests/cv/schema.test.ts`). |
| AC-3: Built-in and custom sections with add/edit/delete/reorder | T1, T4, T5, T10 | PASS | Implemented in `useProfile.ts`, `CvEditor.tsx`, `SectionEditor.tsx`, and `EntryEditor.tsx`. |
| AC-4: Autosave in browser and corrupted storage recovery | T2, T4, T10 | PASS | `ProfileStore` in `src/lib/cv/profileStore.ts` flags corrupted JSON and offers reset (`tests/cv/profileStore.test.ts`). |
| AC-5: Live Europass-style A4 preview, plain text only | T7, T10 | PASS | `CvPreview.tsx` renders React text nodes only and hides empty entries/sections. |
| AC-6: Print / Save as PDF hides editor and keeps real values | T7, T10 | PASS | `src/styles/cv-print.css` hides non-preview elements and formats A4 portrait pages. |
| AC-7: Section and field privacy toggles with Lock icon + "Private" text | T3, T6, T10 | PASS | `PrivacyToggle.tsx` displays lock icon and "Private" label; personal fields default to private. |
| AC-8: "What the AI sees" panel with deterministic placeholders | T3, T6, T10 | PASS | `redactProfile` in `src/lib/cv/redact.ts` and `AiViewPanel.tsx` replace only marked fields (`tests/cv/redact.test.ts`). |
| AC-9: `restorePlaceholders` restores original values | T3, T10 | PASS | Verified in `tests/cv/redact.test.ts`; unknown placeholders remain untouched. |
| AC-10: Export JSON warning & Import JSON validation (1 MB cap, prototype pollution guard) | T1, T8, T10 | PASS | `exportImport.ts` strips `__proto__`, enforces 1 MB cap, and validates schema (`tests/cv/exportImport.test.ts`). |
| AC-11: Delete profile with confirmation | T2, T8, T10 | PASS | `DeleteProfileDialog.tsx` confirms before calling `resetProfile`. |
| AC-12: Zero network requests or third-party assets on `/cv` | T2, T9, T10 | PASS | Verified in `tests/cv/profileStore.test.ts` and CSP in `next.config.js`. |
| AC-13: Responsive 375px tabs and keyboard accessibility | T5, T9, T10 | PASS | `CvWorkspace.tsx` provides mobile tab switcher (`Editor` / `CV Preview` / `What AI Sees`). |
| AC-14: Local storage and Europass-style disclaimer visible | T6, T9, T10 | PASS | Banner in `CvWorkspace.tsx` states local-only storage and non-official Europass layout. |

## Authors and review

- Feature owner (author): Illia Yerokhin.
- Co-authors (other members whose code or checks are part of this feature):
  - Artem Ankudinov: verification checklist (`fdb14e8`)
- Review: the author reviewed the feature with AI assistance before merging PRs #1 to #3 (2026-11-09); the co-author (Artem Ankudinov) took part in the review.
- Statuses and evidence were re-checked with an AI assistant (Claude Code) on 2026-11-28.
