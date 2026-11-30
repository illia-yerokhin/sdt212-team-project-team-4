import { beforeEach, describe, expect, it, vi } from "vitest";
const state = vi.hoisted(() => ({ lookup: vi.fn(), fetch: vi.fn(), agents: [] as any[] }));
vi.mock("node:dns/promises", () => ({ lookup: state.lookup }));
vi.mock("undici", () => ({
  fetch: state.fetch,
  Agent: class {
    close = vi.fn(async () => {});
    destroy = vi.fn(async () => {});
    constructor(public options: any) { state.agents.push(this); }
  },
}));
import { createProviderFetch, isPublicAddress, resolveProviderAddress } from "../src/lib/providerTransport";

describe("custom provider transport", () => {
  beforeEach(() => {
    vi.clearAllMocks(); state.agents = [];
    state.lookup.mockResolvedValue([{ address: "93.184.216.34", family: 4 }]);
    state.fetch.mockResolvedValue(new Response("ok"));
  });
  it.each(["127.0.0.1", "10.0.0.1", "169.254.169.254", "172.16.0.1", "192.168.1.1", "100.64.1.1", "0.0.0.0", "224.0.0.1", "198.18.0.1", "::1", "::ffff:127.0.0.1", "fc00::1", "fe80::1", "2001:db8::1", "2002:7f00:1::"])("blocks non-public destination %s", (address) => expect(isPublicAddress(address)).toBe(false));
  it("allows global IPv4 and IPv6 destinations", () => {
    expect(isPublicAddress("93.184.216.34")).toBe(true);
    expect(isPublicAddress("2606:4700:4700::1111")).toBe(true);
  });
  it("rejects mixed DNS answers before sending credentials", async () => {
    state.lookup.mockResolvedValue([{ address: "93.184.216.34", family: 4 }, { address: "10.0.0.1", family: 4 }]);
    await expect(resolveProviderAddress("api.provider.com")).rejects.toThrow("public internet");
    expect(state.fetch).not.toHaveBeenCalled();
  });
  it("pins the approved DNS address and disables redirects while preserving streaming", async () => {
    const fetch = createProviderFetch("https://api.provider.com/v1");
    const response = await fetch("https://api.provider.com/v1/chat/completions", { method: "POST", headers: { Authorization: "Bearer fake-key" }, body: "{}" });
    expect(await response.text()).toBe("ok");
    expect(state.lookup).toHaveBeenCalledTimes(1);
    const callback = vi.fn();
    state.agents[0].options.connect.lookup("api.provider.com", { all: true }, callback);
    expect(callback).toHaveBeenCalledWith(null, [{ address: "93.184.216.34", family: 4 }]);
    expect(state.fetch.mock.calls[0][1]).toMatchObject({ redirect: "error", dispatcher: state.agents[0], headers: { Authorization: "Bearer fake-key" } });
    expect(state.agents[0].close).toHaveBeenCalled();
  });
  it("refuses a cross-provider or changed endpoint before DNS or HTTP", async () => {
    const fetch = createProviderFetch("https://api.provider.com/v1");
    await expect(fetch("https://other.provider.com/v1/models")).rejects.toThrow("configured provider");
    await expect(fetch("https://api.provider.com/v1/models?secret=value")).rejects.toThrow("configured provider");
    expect(state.lookup).not.toHaveBeenCalled();
    expect(state.fetch).not.toHaveBeenCalled();
  });
  it("closes connections on transport failures and respects cancellation", async () => {
    state.fetch.mockRejectedValue(new Error("fetch failed"));
    const fetch = createProviderFetch("https://api.provider.com/v1");
    await expect(fetch("https://api.provider.com/v1/models")).rejects.toThrow("fetch failed");
    expect(state.agents[0].destroy).toHaveBeenCalled();
    const controller = new AbortController(); controller.abort();
    state.fetch.mockClear();
    await expect(fetch("https://api.provider.com/v1/models", { signal: controller.signal })).rejects.toThrow("cancelled");
    expect(state.fetch).not.toHaveBeenCalled();
  });
});
