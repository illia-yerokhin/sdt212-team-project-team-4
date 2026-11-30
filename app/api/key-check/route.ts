import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { mapProviderError } from "@/lib/errors";
import { DEFAULT_CONNECTION, ModelIdSchema, ProviderConnectionSchema } from "@/lib/providerConfig";
import { createProviderFetch, ProviderConnectionError } from "@/lib/providerTransport";

const InputSchema = z.object({ connection: ProviderConnectionSchema.optional(), model: ModelIdSchema.optional() }).strict();

async function boundedJson(response: Response) {
  if (!response.body) throw new Error("Empty response");
  const reader = response.body.getReader();
  const parts: Uint8Array[] = [];
  let bytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 1_048_576) { await reader.cancel(); throw new Error("Response too large"); }
      parts.push(value);
    }
  } finally { reader.releaseLock(); }
  return JSON.parse(Buffer.concat(parts).toString("utf8"));
}

export async function POST(req: NextRequest) {
  let key = "";
  let custom = false;
  try {
    key = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
    if (!key) return NextResponse.json({ ok: false, error: "Enter an API key." }, { status: 401 });
    const raw = await req.text();
    if (new TextEncoder().encode(raw).length > 4096) return NextResponse.json({ ok: false, error: "Connection settings are too large." }, { status: 413 });
    let input: unknown;
    try { input = raw ? JSON.parse(raw) : {}; }
    catch { return NextResponse.json({ ok: false, error: "Invalid connection settings." }, { status: 400 }); }
    const parsed = InputSchema.safeParse(input);
    if (!parsed.success) return NextResponse.json({ ok: false, error: "Enter a valid public HTTPS API base and model ID." }, { status: 400 });
    const connection = parsed.data.connection ?? DEFAULT_CONNECTION;
    custom = connection.kind === "custom";
    if (custom && !parsed.data.model) return NextResponse.json({ ok: false, error: "Enter the model ID before checking this connection." }, { status: 400 });
    const requestFetch = connection.kind === "custom" ? createProviderFetch(connection.baseUrl) : fetch;
    const endpoint = connection.kind === "custom" ? `${connection.baseUrl}/models` : "https://openrouter.ai/api/v1/key";
    const response = await requestFetch(endpoint, {
      method: "GET", headers: { Authorization: `Bearer ${key}` },
      signal: AbortSignal.any([req.signal, AbortSignal.timeout(15_000)]), redirect: "error",
    });
    if (!response.ok) {
      await response.body?.cancel();
      const mapped = mapProviderError(response.status, key, custom);
      return NextResponse.json({ ok: false, ...mapped }, { status: response.status });
    }
    const data = await boundedJson(response);
    if (custom) {
      if (!Array.isArray(data?.data) || !data.data.some((model: unknown) => model && typeof model === "object" && "id" in model && typeof model.id === "string")) {
        return NextResponse.json({ ok: false, error: "The API did not return an OpenAI-compatible /models response. Check its Base URL." }, { status: 502 });
      }
      return NextResponse.json({ ok: true, label: "Compatible API", modelListed: data.data.some((model: { id?: string }) => model.id === parsed.data.model) });
    }
    return NextResponse.json({ ok: true, label: data?.data?.label ?? "OpenRouter Key", limit: data?.data?.limit ?? null, usage: data?.data?.usage ?? null });
  } catch (error) {
    const mapped = mapProviderError(error, key, custom);
    return NextResponse.json({ ok: false, ...mapped, ...(error instanceof ProviderConnectionError ? { message: error.message } : {}) }, { status: error instanceof ProviderConnectionError ? 400 : 502 });
  }
}
