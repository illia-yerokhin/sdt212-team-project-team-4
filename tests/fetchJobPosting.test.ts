import { describe, it, expect, vi } from "vitest";
import { fetchJobPosting, MAX_FETCH_BYTES } from "../src/lib/context/fetchJobPosting";
import { isMcpToolAllowed } from "../src/lib/mcp/config";

const OK_URL = "https://djinni.co/jobs/123-node-developer/";

function htmlResponse(body: string, init: ResponseInit = {}): Response {
  return new Response(body, { status: 200, headers: { "content-type": "text/html; charset=utf-8" }, ...init });
}

function redirect(location: string): Response {
  return new Response(null, { status: 302, headers: { location } });
}

describe("fetchJobPosting", () => {
  it("returns sanitized text and the page title for an allowlisted URL", async () => {
    const f = vi.fn(async () =>
      htmlResponse(
        "<!doctype html><html><head><title>Node developer | Djinni</title><script>steal()</script></head><body><h1>Node developer</h1><p>PostgreSQL&nbsp;&amp; AWS</p>​</body></html>"
      )
    );
    const res = await fetchJobPosting(OK_URL, { fetch: f as any });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.title).toBe("Node developer | Djinni");
    expect(res.text).toContain("Node developer");
    expect(res.text).not.toMatch(/doctype/i);
    expect(res.text).toContain("PostgreSQL");
    expect(res.text).not.toContain("steal");
    expect(res.text).not.toContain("<");
    expect(res.text).not.toContain("​");
    const init = (f.mock.calls[0] as any)[1];
    expect(init.redirect).toBe("manual");
    expect(init.credentials).toBe("omit");
  });

  it.each([
    ["a host outside the list", "https://evil.example.com/jobs/1"],
    ["a non-https link", "http://djinni.co/jobs/1"],
    ["a credentialed link", "https://user:pw@djinni.co/jobs/1"],
  ])("refuses %s without fetching", async (_label, url) => {
    const f = vi.fn();
    const res = await fetchJobPosting(url, { fetch: f as any });
    expect(res.ok).toBe(false);
    expect(f).not.toHaveBeenCalled();
  });

  it("follows a redirect inside the allowlist and refuses one that leaves it", async () => {
    const inside = vi.fn()
      .mockResolvedValueOnce(redirect("/jobs/456/"))
      .mockResolvedValueOnce(htmlResponse("<p>Moved posting</p>"));
    const ok = await fetchJobPosting(OK_URL, { fetch: inside as any });
    expect(ok).toMatchObject({ ok: true, url: "https://djinni.co/jobs/456/" });

    const outside = vi.fn().mockResolvedValueOnce(redirect("https://evil.example.com/steal"));
    const bad = await fetchJobPosting(OK_URL, { fetch: outside as any });
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.error).toMatch(/outside the allowed job sites/);
    expect(outside).toHaveBeenCalledTimes(1);
  });

  it("stops after too many redirects", async () => {
    const loop = vi.fn(async () => redirect("/jobs/again/"));
    const res = await fetchJobPosting(OK_URL, { fetch: loop as any });
    expect(res).toEqual({ ok: false, error: "The site redirected too many times." });
  });

  it("refuses a response over the size cap", async () => {
    const big = "a".repeat(MAX_FETCH_BYTES + 10);
    const res = await fetchJobPosting(OK_URL, { fetch: (async () => htmlResponse(big)) as any });
    expect(res).toEqual({ ok: false, error: "The page is too large to read." });
  });

  it("times out on a slow site", async () => {
    const slow = vi.fn((_url: string, init: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init.signal?.addEventListener("abort", () => reject(new Error("aborted")));
      })
    );
    const res = await fetchJobPosting(OK_URL, { fetch: slow as any, timeoutMs: 20 });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toMatch(/too long/);
  });

  it("explains login walls, error statuses and non-text content", async () => {
    const r403 = await fetchJobPosting(OK_URL, { fetch: (async () => new Response("", { status: 403 })) as any });
    expect(r403.ok === false && r403.error).toMatch(/login/);
    const r500 = await fetchJobPosting(OK_URL, { fetch: (async () => new Response("", { status: 500 })) as any });
    expect(r500.ok === false && r500.error).toMatch(/status 500/);
    const pdf = await fetchJobPosting(OK_URL, {
      fetch: (async () => new Response("%PDF", { status: 200, headers: { "content-type": "application/pdf" } })) as any,
    });
    expect(pdf.ok).toBe(false);
  });

  it("is registered on the MCP server but not exposed to the chat agent yet", () => {
    expect(isMcpToolAllowed("job-search-assistant", "fetch_job_posting")).toBe(false);
  });
});
