import { checkJobUrl } from "./allowlist";
import { sanitizeSourceText } from "./sanitize";
import { MAX_SOURCE_CHARS, MAX_SOURCE_TITLE_CHARS } from "./schema";
import { truncateText } from "./untrusted";

/**
 * Server-side fetch of one allowlisted job page (job-context T9).
 * Used by the `fetch_job_posting` MCP tool and by the user's "Add link" button.
 * Every hop of a redirect is checked against the same allowlist, no cookies or
 * credentials are sent, and the page is reduced to plain text before it leaves.
 */

export const FETCH_TIMEOUT_MS = 8_000;
export const MAX_FETCH_BYTES = 1_000_000;
export const MAX_REDIRECTS = 3;

export type FetchJobPostingResult =
  | { ok: true; url: string; host: string; label: string; title: string; text: string; truncated: boolean }
  | { ok: false; error: string };

export interface FetchJobPostingDeps {
  fetch?: typeof fetch;
  timeoutMs?: number;
}

const ALLOWED_CONTENT_TYPES = ["text/html", "text/plain", "application/xhtml+xml"];

async function readCapped(res: Response, maxBytes: number): Promise<string | null> {
  if (!res.body) return "";
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const all = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    all.set(c, offset);
    offset += c.byteLength;
  }
  return new TextDecoder("utf-8", { fatal: false }).decode(all);
}

function extractTitle(html: string): string {
  const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const raw = m ? sanitizeSourceText(m[1]) : "";
  return raw.replace(/\s+/g, " ").trim().slice(0, MAX_SOURCE_TITLE_CHARS);
}

export async function fetchJobPosting(rawUrl: string, deps: FetchJobPostingDeps = {}): Promise<FetchJobPostingResult> {
  const doFetch = deps.fetch ?? globalThis.fetch;
  const timeoutMs = deps.timeoutMs ?? FETCH_TIMEOUT_MS;

  const first = checkJobUrl(rawUrl);
  if (!first.ok) return { ok: false, error: first.reason };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    let current = first;
    let res: Response | undefined;

    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      res = await doFetch(current.url.href, {
        method: "GET",
        redirect: "manual",
        credentials: "omit",
        signal: controller.signal,
        headers: { Accept: "text/html,text/plain;q=0.9", "User-Agent": "JobSearchAssistant/1.0 (job posting reader)" },
      });

      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get("location");
        if (!location) return { ok: false, error: "The site sent a redirect without a target." };
        if (hop === MAX_REDIRECTS) return { ok: false, error: "The site redirected too many times." };
        let nextHref: string;
        try {
          nextHref = new URL(location, current.url).href;
        } catch {
          return { ok: false, error: "The site redirected to an invalid link." };
        }
        const next = checkJobUrl(nextHref);
        if (!next.ok) {
          return { ok: false, error: `The page redirected outside the allowed job sites (${next.reason}). Paste the text instead.` };
        }
        current = next;
        continue;
      }
      break;
    }

    if (!res) return { ok: false, error: "The page could not be fetched." };
    if (res.status === 401 || res.status === 403) {
      return { ok: false, error: `${current.label} refused the request (it may need a login). Open the page, copy the posting and paste it.` };
    }
    if (!res.ok) return { ok: false, error: `${current.label} answered with status ${res.status}. Paste the text instead.` };

    const type = (res.headers.get("content-type") ?? "").toLowerCase();
    if (type && !ALLOWED_CONTENT_TYPES.some((t) => type.includes(t))) {
      return { ok: false, error: "The link is not a web page with text." };
    }
    const declared = Number(res.headers.get("content-length") ?? "0");
    if (declared > MAX_FETCH_BYTES) return { ok: false, error: "The page is too large to read." };

    const body = await readCapped(res, MAX_FETCH_BYTES);
    if (body === null) return { ok: false, error: "The page is too large to read." };

    const clean = sanitizeSourceText(body);
    if (!clean.trim()) return { ok: false, error: "No readable text was found on the page. Paste the text instead." };
    const { text, truncated } = truncateText(clean, MAX_SOURCE_CHARS);

    return {
      ok: true,
      url: current.url.href,
      host: current.host,
      label: current.label,
      title: extractTitle(body) || `${current.label} posting`,
      text,
      truncated,
    };
  } catch (err) {
    if (controller.signal.aborted) return { ok: false, error: "The site took too long to answer. Paste the text instead." };
    return { ok: false, error: "The page could not be fetched. Paste the text instead." };
  } finally {
    clearTimeout(timer);
  }
}
