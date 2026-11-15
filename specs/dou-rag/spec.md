# DOU vacancy search and local RAG

## Goal

Automatically download DOU vacancy descriptions and source links, index them in the browser, and answer questions using cited retrieved passages. No browser extension, account, or manual copying is required. New UI, code, tests, errors, and documentation are in English; vacancy text keeps its original language.

## Components

- `src/lib/jobSources/dou.ts`: read the official RSS feed, parse HTML descriptions, validate and canonicalize source URLs, deduplicate records, and normalize source metadata.
- `app/api/jobs/dou/route.ts`: bounded same-origin search endpoint without an AI key. Generated HTTPS feed URLs only, no redirects, 12-second request timeout, 2 MiB download limit.
- `src/lib/jobs/`: validated records, browser storage, upsert/remove/clear actions, and fetch client. At most 100 records and 12,000 description characters per record.
- `src/lib/rag/`: BM25 retrieval over overlapping windows; maximum 5 cited passages, optional source filters, explicit not_found. The index reflects current storage.
- `/jobs`: search and automatic import, collection management, full-description preview, and no-key retrieval preview.
- Tools: search_dou_vacancies (client write, approval before local saving) and search_vacancy_materials (client read). Local tools do not require MCP.
- Chat: automatically attach relevant reference passages for all models; preserve structured tool calls/results and source cards. Old Work.ua snapshot links remain supported for compatibility.

## Acceptance criteria

1. A search downloads matching DOU RSS records with description text and original canonical URLs in one request, without browser automation or copy/paste.
2. Invalid requests, source URLs, substituted HTML, oversized downloads, missing descriptions, source failures, and request cancellation produce explicit errors. No fabricated results or arbitrary URL fetching.
3. Saved records survive reload; the same ID is updated, not duplicated. Removing/clearing records affects subsequent retrieval. Storage failures are reported.
4. Questions return existing verbatim passages with source metadata or explicit not_found. Search does not claim complete coverage of a vacancy or the market.
5. Retrieved text remains untrusted data. Source URLs must match source IDs, and invented vacancy links are not rendered as verified clickable citations.
6. Chat retrieval works with models without tool calling. Actual LLM responses use the user's existing OpenRouter key; automated tests make no paid provider requests.

## Limits

The RSS feed is a recent subset of matching vacancies, not a complete archive. Import up to 10 per request. No embeddings, translation, structured salary/experience filters, automatic closed-job detection, background crawling, profile indexing, skills loading, or job applications. Metadata absent from the source remains unknown.

## Verification

Direct HTTP requests to the official DOU Python RSS feed and a source vacancy page returned 200. The feed contained 25 items with full description content. Unit/integration tests cover the parser, download bounds, source identity, route validation, storage, retrieval, and citation rendering. Browser verification covers real automatic import, reload persistence, and cited local retrieval. Model-generated answer quality requires the user's API key and selected model.
