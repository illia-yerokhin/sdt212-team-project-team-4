# Configurable API providers

Owner: Andrii Moroz. Implementation and test preparation assisted by OpenAI Codex.

## Behavior

- OpenRouter remains the default. Existing stored settings and unscoped legacy keys continue to mean OpenRouter.
- Settings offers Custom OpenAI-compatible API with API Base URL, exact Model ID and an explicit tool-calling capability switch, off by default.
- The applied connection is shared by chat streaming, RAG/skill answers, tool steps and quiz grading. OpenRouter model IDs are not reused as a custom provider's default model.
- Key checks use OpenRouter's current `/api/v1/key` endpoint or the custom base's `/models`. The check never generates a completion. A readable model list confirms endpoint access; it does not prove that the selected model permits generation or that an endpoint with public model listings has authenticated the key.
- A key is scoped to the provider and normalized Base URL. Changing destinations does not automatically reuse another connection's credential. Keys remain browser-held and are sent in the Authorization header for each request.
- Provider settings persist locally. Settings and onboarding show the applied destination, model, privacy and billing behavior in English.

## Compatibility and boundaries

Custom services must accept Bearer authentication, return OpenAI-shaped `GET /models` JSON, and support streaming `POST /chat/completions`. Quiz grading also requires ordinary Chat Completions generation; it retains the existing JSON-text fallback when structured output is unavailable. Tool support must be enabled only for a provider/model that implements it.

Only public HTTPS hosts on port 443 are accepted. Credentials in URLs, query strings, fragments, literal IPs, localhost/private/special DNS answers and redirects are rejected. DNS is resolved and checked for each request, then the approved address is pinned to the TLS connection to prevent DNS rebinding. No browser CORS relaxation or CSP widening is needed because requests use the app's same-origin proxy.

Local Ollama/private-network servers, native Anthropic/Gemini protocols, Azure query/header authentication, Responses-only APIs and arbitrary custom headers are outside this implementation. A custom model list is bounded to 1 MiB and 15 seconds; generation has a 90-second deadline. Public custom API error bodies are not echoed into UI messages or server logs.

## Acceptance criteria

1. A user can select either provider, apply normalized Base URL/model settings and retain them after reload.
2. Existing OpenRouter keys cannot silently reach a new API destination; custom keys are scoped to their saved endpoint.
3. Chat and quiz routes validate and use the same selected connection; custom tool support is explicit.
4. Streaming text and tool calls work through the existing SDK's compatible Chat Completions path.
5. Unsafe destinations are rejected before credential transmission, and redirects cannot move a request to another host.
6. Regression tests and the production build pass; live account/model access is reported separately from simulated provider tests.
