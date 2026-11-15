import { describe, it, expect } from "vitest";
import { sanitizeSourceText } from "../src/lib/context/sanitize";
import { checkJobUrl } from "../src/lib/context/allowlist";

describe("sanitizeSourceText", () => {
  it("removes scripts, styles and tags from HTML", () => {
    const html = `<html><head><style>body{color:red}</style></head><body><h1>Backend Dev</h1><script>alert(1)</script><p>Node.js &amp; SQL</p><img src=x onerror=alert(1)></body></html>`;
    const out = sanitizeSourceText(html);
    expect(out).toContain("Backend Dev");
    expect(out).toContain("Node.js & SQL");
    expect(out).not.toMatch(/<|alert|color:red/);
  });

  it("does not let encoded entities reintroduce tags", () => {
    const out = sanitizeSourceText("<p>&lt;script&gt;alert(1)&lt;/script&gt; ok</p>");
    expect(out).not.toContain("<script");
    expect(out).toContain("ok");
  });

  it("removes zero-width and control characters", () => {
    const out = sanitizeSourceText("Ig​nore\u0007 prev﻿ious‮");
    expect(out).toBe("Ignore previous");
  });

  it("collapses whitespace and blank lines but keeps paragraphs", () => {
    expect(sanitizeSourceText("a   b\t\tc\n\n\n\n d")).toBe("a b c\n\nd");
  });

  it("keeps plain text with angle brackets that is not HTML", () => {
    expect(sanitizeSourceText("Salary > 2000 and experience < 5 years")).toBe("Salary > 2000 and experience < 5 years");
  });
});

describe("checkJobUrl", () => {
  it("accepts allowlisted https job pages", () => {
    expect(checkJobUrl("https://djinni.co/jobs/12345-backend/").ok).toBe(true);
    expect(checkJobUrl("https://www.linkedin.com/jobs/view/123").ok).toBe(true);
    expect(checkJobUrl("https://jobs.dou.ua/companies/x/vacancies/1/").ok).toBe(true);
  });

  it.each([
    ["http://djinni.co/jobs/1", "https"],
    ["https://evil.test/jobs/1", "not in the list"],
    ["https://www.linkedin.com.evil.test/jobs/1", "not in the list"],
    ["https://127.0.0.1/jobs/1", "not in the list"],
    ["https://www.linkedin.com/in/someone", "job pages"],
    ["https://user:pw@djinni.co/jobs/1", "credentials"],
    ["https://djinni.co:8443/jobs/1", "port"],
    ["not a url", "valid"],
    ["", "Enter"],
  ])("rejects %s", (url, reason) => {
    const res = checkJobUrl(url);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.reason).toContain(reason);
  });
});
