# Technical plan

- Keep browser-safe provider schemas, endpoint identity and key-format hints in providerConfig.ts.
- Add the provider connection to settings and request schemas. Preserve the OpenRouter factory for existing callers and evaluation harnesses; use an explicit `.chat(model)` factory for custom APIs.
- Protect custom server requests with public-address validation, pinned DNS, no redirects and bounded timeouts. Use Undici as a direct dependency.
- Scope saved credentials to the normalized endpoint and refresh the key gate when connection settings change. An in-flight key check cannot save its result under a different destination.
- Share the applied connection between chat, tool steps and quiz grading. Adapt public errors and technical logs for custom endpoints.
- Verify local migration, credential isolation, URL/DNS boundaries, key inspection, actual SDK stream parsing, route selection and the production settings UI.
