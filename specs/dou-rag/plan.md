# DOU RAG: implementation plan

1. Read only generated DOU RSS URLs through a bounded server endpoint. Parse descriptions and canonical source identities, reporting missing/shortened content.
2. Store validated snapshots in the browser and derive a BM25 index from current records. Keep imports, removals and retrieval independent of the user's AI key.
3. Add the jobs workspace, cited retrieval preview, local read tool and approved search/save tool.
4. Supply reference passages automatically in General chat, including models without tools. Keep the existing attached-context path and untrusted-result framing.
5. Integrate selected career skills with complete snapshots while preserving General chat's Context, quiz, MCP and guardrail features.
6. Verify parsing, boundaries, storage, retrieval, source rendering and integration. Keep model-quality evaluation separate from no-key tests.
