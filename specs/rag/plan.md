# rag: technical plan

> Status: original proposal. The implemented DOU architecture and limits are documented in [DOU search and local RAG](../dou-rag/spec.md).

## Choices

- Keyword retrieval in the browser: chunk the saved text and score chunks by keyword overlap (BM25 or TF-IDF). It is free, needs no embedding model and keeps the data local.
- Exposed to the agent as one `read` tool, `search_materials` (`runsOn: client`), as the project architecture says RAG is reached through tools.
- A source is any record with an id, a title and text. Vacancies are the first source; the profile is added as another source later without changing the search.

## Components and files

```
src/lib/rag/
  chunk.ts                 # split a source into chunks with source id and position
  search.ts                # score chunks for a query, return top K or "nothing found"
src/lib/tools/
  searchMaterials.ts       # read tool wrapping search over all sources
tests/
  chunk.test.ts
  search.test.ts
```

## Data flow

The model calls `search_materials` with a query. The tool reads the sources from the stores (vacancies now), chunks them, scores them, and returns up to `K` fragments with citations, or the "nothing found" result. The model answers and names the sources.

## Agent task and tools

- Agent task: answer questions from the user's own materials, with citations, or say that nothing was found.
- Tools: `search_materials` (read): returns cited fragments or "nothing found".

## Existing constraints

- Needs the vacancy store from `tools` and the registry from `agent`.
- Search runs in the browser, so very large materials may be slow. Chunks can be cached later.

## Risks and re-planning

- Open risk: keyword search misses paraphrases ("container" versus "Docker"). Check on the test questions in T4.
- Assumption that would require re-planning: keyword search is accurate enough. If not, embeddings are needed, which changes where the index lives and what it costs.
