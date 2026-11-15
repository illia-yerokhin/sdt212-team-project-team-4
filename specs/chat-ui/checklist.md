# chat-ui: verification checklist

Owner: Artem Ankudinov (`guardrails`)

| Criterion | Status | Evidence |
| --- | --- | --- |
| AC-1: Streamed reply in chat window | PASS | `ChatWindow.tsx` consumes async iterable events and appends chunks incrementally. |
| AC-2: Trimmed conversation history passed (`MAX_HISTORY_MESSAGES`) | PASS | `trimHistory` in `src/lib/limits.ts` slices to last 20 messages (`tests/limits.test.ts`). |
| AC-3: Stop button ends stream and keeps partial text | PASS | `AbortController` in `ChatWindow.tsx` aborts stream while preserving accumulated assistant text. |
| AC-4: Enter sends, Shift+Enter adds newline, empty rejected | PASS | Handled in `Composer.tsx` and validated via `validateMessage` (`tests/limits.test.ts`). |
| AC-5: Create and switch conversations with title and date | PASS | `useConversations.ts` and `ConversationList.tsx` display title and formatted date. |
| AC-6: Confirmation dialogs for delete and clear all | PASS | `ConfirmDialog.tsx` gates single deletion and full wipe; Escape/Cancel leaves data untouched. |
| AC-7: LocalStorage persistence and corrupted data recovery | PASS | `LocalStorageAdapter` in `src/lib/storage.ts` catches JSON errors and returns empty state safely (`tests/storage.test.ts`). |
| AC-8: `MAX_MESSAGE_CHARS` validation keeps input text | PASS | `Composer.tsx` blocks >4000 chars, displays alert, and preserves textarea value. |
| AC-9: Error banner with one-click Retry keeping text | PASS | `ErrorBanner.tsx` renders alert role and retries `lastUserText`. |
| AC-10: Markdown rendering with raw HTML disabled | PASS | `MessageBubble.tsx` uses `react-markdown` without `rehype-raw`; `<script>` renders as plain text. |
| AC-11: Privacy notice visible in UI | PASS | `PrivacyNotice.tsx` mounted at top of main view in `app/page.tsx`. |
| AC-12: Responsive at 375px and keyboard accessible | PASS | Mobile drawer in `app/page.tsx` and `aria-label` attributes on all controls. |
| AC-13: Local build, `.env.example` clean, CSP headers set | PASS | `next.config.js` sets strict CSP, `X-Frame-Options: DENY`, and `.env.example` has no secrets. |
| AC-14: Seam architecture via `Responder` interface | PASS | `ChatWindow` depends only on `Responder` from `src/lib/responder.ts`. |
