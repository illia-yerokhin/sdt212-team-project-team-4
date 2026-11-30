import { load } from "cheerio";
import { buildDouSearchUrl, MAX_DESCRIPTION_CHARS, normalizeDouUrl, Vacancy, VacancySchema, VacancySearchResult, VacancySearchSchema } from "../jobs/schema";

const MAX_FEED_BYTES = 2 * 1024 * 1024;

export class DouError extends Error {
  constructor(public readonly code: "unavailable" | "parse_error" | "invalid_request", message: string, public readonly status = 502) { super(message); }
}

export function buildDouFeedUrl(query: string): string {
  const url = new URL("https://jobs.dou.ua/vacancies/feeds/");
  url.searchParams.set("search", query.trim());
  return url.href;
}

function plainDescription(markup: string): string {
  const $ = load(markup);
  $("script, style, iframe, noscript, form, button").remove();
  $("br").replaceWith("\n");
  $("p, li, h1, h2, h3, h4, div").append("\n");
  return $.root().text().replace(/[\t\r ]+/g, " ").replace(/ *\n */g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

// DOU escapes entities in feed titles twice (`&amp;nbsp;`), so one layer survives XML parsing.
const NAMED_ENTITIES: Record<string, string> = { nbsp: " ", amp: "&", quot: "\"", apos: "'", lt: "<", gt: ">" };
function decodeTitleEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity: string) => {
    if (entity[0] !== "#") return NAMED_ENTITIES[entity.toLowerCase()] ?? match;
    const code = entity[1] === "x" || entity[1] === "X" ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code === 0xa0 ? 0x20 : code) : match;
  });
}

export function parseDouFeed(xml: string, limit: number, fetchedAt = Date.now()): { vacancies: Vacancy[]; warnings: string[] } {
  const $ = load(xml, { xmlMode: true });
  if ($("rss > channel").length !== 1) throw new DouError("parse_error", "DOU returned an unrecognized RSS feed. No vacancies were saved.");
  const vacancies: Vacancy[] = [];
  const warnings: string[] = [];
  const seen = new Set<string>();
  const items = $("rss > channel > item").toArray();
  for (const item of items) {
    if (vacancies.length >= limit) break;
    const row = $(item);
    const sourceUrl = normalizeDouUrl(row.children("link").text().trim());
    if (!sourceUrl || seen.has(sourceUrl)) continue;
    const fullTitle = decodeTitleEntities(row.children("title").text()).trim();
    // DOU's feed title is "Role в Company, Location". Preserve source wording.
    const separator = fullTitle.lastIndexOf(" в ");
    const companyAndLocation = separator >= 0 ? fullTitle.slice(separator + 3) : "";
    const comma = companyAndLocation.indexOf(", ");
    const description = plainDescription(row.children("description").text());
    const parsed = VacancySchema.safeParse({
      id: `dou:${sourceUrl.match(/\/(\d+)\/$/)![1]}`, source: "dou.ua", sourceUrl,
      title: (separator >= 0 ? fullTitle.slice(0, separator) : fullTitle).slice(0, 300),
      company: (comma >= 0 ? companyAndLocation.slice(0, comma) : companyAndLocation).slice(0, 300),
      location: (comma >= 0 ? companyAndLocation.slice(comma + 2) : "").slice(0, 300),
      salary: "", description: description.slice(0, MAX_DESCRIPTION_CHARS), fetchedAt,
      publishedAt: row.children("pubDate").text().trim().slice(0, 100) || undefined,
      importedManually: false,
    });
    if (!parsed.success) { warnings.push(`A DOU item with an incomplete description was skipped: ${sourceUrl}`); continue; }
    if (description.length > MAX_DESCRIPTION_CHARS) warnings.push(`The description at ${sourceUrl} was shortened to ${MAX_DESCRIPTION_CHARS} characters.`);
    seen.add(sourceUrl); vacancies.push(parsed.data);
  }
  if (items.length && !vacancies.length) throw new DouError("parse_error", "The DOU feed contained no valid vacancy descriptions. No vacancies were saved.");
  return { vacancies, warnings };
}

async function fetchDouFeed(query: string, signal?: AbortSignal): Promise<string> {
  try {
    const response = await fetch(buildDouFeedUrl(query), {
      headers: { Accept: "application/rss+xml, application/xml, text/xml", "User-Agent": "JobSearchAssistant/0.1 (public DOU RSS reader)" },
      redirect: "manual", cache: "no-store",
      signal: AbortSignal.any([AbortSignal.timeout(12000), ...(signal ? [signal] : [])]),
    });
    if (!response.ok) throw new DouError("unavailable", `DOU returned HTTP ${response.status}. Please try again later.`);
    if (!/(?:rss|xml)/i.test(response.headers.get("content-type") ?? "")) throw new DouError("parse_error", "DOU returned an unexpected content type instead of its RSS feed.");
    if (Number(response.headers.get("content-length")) > MAX_FEED_BYTES) throw new DouError("unavailable", "The DOU feed exceeds the download limit.");
    const reader = response.body?.getReader();
    if (!reader) throw new DouError("unavailable", "DOU returned an empty response.");
    const chunks: Uint8Array[] = [];
    let size = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > MAX_FEED_BYTES) { await reader.cancel(); throw new DouError("unavailable", "The DOU feed exceeds the download limit."); }
        chunks.push(value);
      }
    } finally { reader.releaseLock(); }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
    return new TextDecoder().decode(bytes);
  } catch (error) {
    if (signal?.aborted) throw new DOMException("Search cancelled.", "AbortError");
    if (error instanceof DouError) throw error;
    throw new DouError("unavailable", "The DOU feed could not be reached within the time limit. Please try again later.");
  }
}

export async function searchDou(input: unknown, signal?: AbortSignal): Promise<VacancySearchResult> {
  const parsed = VacancySearchSchema.safeParse(input);
  if (!parsed.success) throw new DouError("invalid_request", "Provide a query of 2–100 characters and a limit of 1–10 vacancies.", 400);
  return { ...parseDouFeed(await fetchDouFeed(parsed.data.query, signal), parsed.data.limit), searchUrl: buildDouSearchUrl(parsed.data.query) };
}
