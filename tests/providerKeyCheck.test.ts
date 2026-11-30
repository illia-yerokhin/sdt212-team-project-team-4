import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const state = vi.hoisted(() => ({ customFetch: vi.fn() }));
vi.mock("../src/lib/providerTransport", async (original) => ({
  ...await original<typeof import("../src/lib/providerTransport")>(),
  createProviderFetch: () => state.customFetch,
}));
import { POST } from "../app/api/key-check/route";
const connection = { kind: "custom", baseUrl: "https://api.provider.com/v1", supportsTools: false };
const request = (body: unknown = {}) => new NextRequest("http://localhost/api/key-check", {
  method: "POST", headers: { Authorization: "Bearer fake-private-key", "Content-Type": "application/json" }, body: JSON.stringify(body),
});

describe("provider-aware key checks", () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.unstubAllGlobals());
  it("keeps legacy clients on OpenRouter and uses its current key inspection endpoint", async () => {
    const fetch = vi.fn(async (..._args: any[]) => Response.json({ data: { label: "test", limit: 1 } }));
    vi.stubGlobal("fetch", fetch);
    expect(await (await POST(request())).json()).toMatchObject({ ok: true, label: "test" });
    expect(fetch.mock.calls[0][0]).toBe("https://openrouter.ai/api/v1/key");
    expect(state.customFetch).not.toHaveBeenCalled();
  });
  it("checks a manual key only at its configured /models endpoint without a completion", async () => {
    const fetch = vi.fn(); vi.stubGlobal("fetch", fetch);
    state.customFetch.mockResolvedValue(Response.json({ data: [{ id: "custom-model" }] }));
    const response = await POST(request({ connection, model: "custom-model" }));
    expect(await response.json()).toMatchObject({ ok: true, modelListed: true });
    expect(state.customFetch.mock.calls[0][0]).toBe(`${connection.baseUrl}/models`);
    expect(state.customFetch.mock.calls[0][1].headers.Authorization).toBe("Bearer fake-private-key");
    expect(fetch).not.toHaveBeenCalled();
  });
  it("rejects unsafe settings before sending a key", async () => {
    const fetch = vi.fn(); vi.stubGlobal("fetch", fetch);
    expect((await POST(request({ connection: { ...connection, baseUrl: "http://127.0.0.1/v1" }, model: "x" }))).status).toBe(400);
    expect((await POST(request({ connection }))).status).toBe(400);
    expect(fetch).not.toHaveBeenCalled(); expect(state.customFetch).not.toHaveBeenCalled();
  });
  it("does not accept an HTML login page or expose provider error bodies", async () => {
    state.customFetch.mockResolvedValue(new Response("<html>login</html>"));
    expect((await POST(request({ connection, model: "custom-model" }))).status).toBe(502);
    state.customFetch.mockResolvedValue(new Response("fake-private-key plus echoed private data", { status: 401 }));
    const response = await POST(request({ connection, model: "custom-model" }));
    expect(response.status).toBe(401);
    const text = await response.text();
    expect(text).not.toContain("fake-private-key"); expect(text).not.toContain("OpenRouter");
  });
  it("bounds model-list responses", async () => {
    state.customFetch.mockResolvedValue(new Response("x".repeat(1_048_577)));
    expect((await POST(request({ connection, model: "custom-model" }))).status).toBe(502);
  });
});
