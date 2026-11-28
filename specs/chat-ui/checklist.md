# chat-ui: verification checklist

Feature owner (author): Illia Yerokhin · Co-authors: Artem Ankudinov, Andrii Moroz · Reviewed by: Illia Yerokhin, with AI assistance; co-authors Artem Ankudinov, Andrii Moroz took part (PRs #1 to #3, 2026-11-09)

| Criterion | Tasks | Status | Evidence |
| --- | --- | --- | --- |
| AC-1: Streamed reply in chat window | T4, T11, T13 | PASS | `ChatWindow.tsx` consumes async iterable events and appends chunks incrementally. |
| AC-2: Trimmed conversation history passed (`MAX_HISTORY_MESSAGES`) | T2, T4, T11, T13 | PASS | `trimHistory` in `src/lib/limits.ts` slices to last 20 messages (`tests/limits.test.ts`). |
| AC-3: Stop button ends stream and keeps partial text | T4, T8, T11, T13 | PASS | `AbortController` in `ChatWindow.tsx` aborts stream while preserving accumulated assistant text. |
| AC-4: Enter sends, Shift+Enter adds newline, empty rejected | T8, T13 | PASS | Handled in `Composer.tsx` and validated via `validateMessage` (`tests/limits.test.ts`). |
| AC-5: Create and switch conversations with title and date | T3, T5, T7, T12, T13 | PASS | `useConversations.ts` and `ConversationList.tsx` display title and formatted date. |
| AC-6: Confirmation dialogs for delete and clear all | T5, T7, T12, T13 | PASS | `ConfirmDialog.tsx` gates single deletion and full wipe; Escape/Cancel leaves data untouched. |
| AC-7: LocalStorage persistence and corrupted data recovery | T3, T5, T12, T13 | PASS | `LocalStorageAdapter` in `src/lib/storage.ts` catches JSON errors and returns empty state safely (`tests/storage.test.ts`). |
| AC-8: `MAX_MESSAGE_CHARS` validation keeps input text | T2, T8, T13 | PASS | `Composer.tsx` blocks >4000 chars, displays alert, and preserves textarea value. |
| AC-9: Error banner with one-click Retry keeping text | T4, T9, T11, T13 | PASS | `ErrorBanner.tsx` renders alert role and retries `lastUserText`. |
| AC-10: Markdown rendering with raw HTML disabled | T6, T13 | PASS | `MessageBubble.tsx` uses `react-markdown` without `rehype-raw`; `<script>` renders as plain text. |
| AC-11: Privacy notice visible in UI | T10, T12, T13 | PASS | `PrivacyNotice.tsx` mounted at top of main view in `app/page.tsx`. |
| AC-12: Responsive at 375px and keyboard accessible | T6, T7, T8, T12, T13 | PASS | Mobile drawer in `app/page.tsx` and `aria-label` attributes on all controls. |
| AC-13: Local build, `.env.example` clean, CSP headers set | T1, T14, T13 | PASS | `next.config.js` sets strict CSP, `X-Frame-Options: DENY`, and `.env.example` has no secrets. |
| AC-14: Seam architecture via `Responder` interface | T4, T11, T12, T13 | PASS | `ChatWindow` depends only on `Responder` from `src/lib/responder.ts`. |

## Authors and review

- Feature owner (author): Illia Yerokhin.
- Co-authors (other members whose code or checks are part of this feature):
  - Artem Ankudinov: verification checklist (`fdb14e8`)
  - Andrii Moroz: career-skill controls and labels in `ChatWindow.tsx` and `MessageBubble.tsx` (`1857f5d`)
- Review: the author reviewed the feature with AI assistance before merging PRs #1 to #3 (2026-11-09); the co-authors (Artem Ankudinov, Andrii Moroz) took part in the review.
- Statuses and evidence were re-checked with an AI assistant (Claude Code) on 2026-11-28.
