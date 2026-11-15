import { z } from "zod";

export const MAX_SAVED_VACANCIES = 100;
export const MAX_DESCRIPTION_CHARS = 12000;

export function buildDouSearchUrl(query: string): string {
  const url = new URL("https://jobs.dou.ua/vacancies/");
  url.searchParams.set("search", query.trim());
  return url.href;
}

export function normalizeDouUrl(value: string): string | null {
  try {
    const url = new URL(value, "https://jobs.dou.ua");
    if (url.origin !== "https://jobs.dou.ua" || url.username || url.password) return null;
    const match = url.pathname.match(/^\/companies\/([a-z0-9_-]+)\/vacancies\/(\d+)\/?$/i);
    return match ? `https://jobs.dou.ua/companies/${match[1]}/vacancies/${match[2]}/` : null;
  } catch { return null; }
}

export function normalizeWorkUaUrl(value: string): string | null {
  try {
    const url = new URL(value, "https://www.work.ua");
    if (url.protocol !== "https:" || !["work.ua", "www.work.ua"].includes(url.hostname) || url.port || url.username || url.password) return null;
    const match = url.pathname.match(/^\/(?:en\/)?jobs\/(\d+)\/?$/);
    return match ? `https://www.work.ua/jobs/${match[1]}/` : null;
  } catch {
    return null;
  }
}

// Old locally saved Work.ua snapshots remain readable; new searches use DOU.
export function normalizeVacancyUrl(value: string): string | null {
  return normalizeDouUrl(value) ?? normalizeWorkUaUrl(value);
}

export function vacancyIdForUrl(value: string): string | null {
  const canonical = normalizeVacancyUrl(value);
  if (!canonical) return null;
  return `${normalizeDouUrl(canonical) ? "dou" : "workua"}:${canonical.match(/\/(\d+)\/$/)![1]}`;
}

export const VacancySchema = z.object({
  id: z.string().regex(/^(?:dou|workua):\d+$/),
  source: z.enum(["dou.ua", "work.ua"]),
  sourceUrl: z.string().url().refine((url) => normalizeVacancyUrl(url) === url, "A canonical vacancy source URL is required."),
  title: z.string().trim().min(1).max(300),
  company: z.string().trim().max(300).default(""),
  location: z.string().trim().max(300).default(""),
  salary: z.string().trim().max(300).default(""),
  description: z.string().trim().min(30).max(MAX_DESCRIPTION_CHARS),
  fetchedAt: z.number().int().nonnegative(),
  publishedAt: z.string().max(100).optional(),
  importedManually: z.boolean().default(false),
}).refine((job) => job.id === vacancyIdForUrl(job.sourceUrl) && job.source === (normalizeDouUrl(job.sourceUrl) ? "dou.ua" : "work.ua"), "Vacancy ID and source must match the source URL.");

export type Vacancy = z.infer<typeof VacancySchema>;

export const VacancySearchSchema = z.object({
  query: z.string().trim().min(2).max(100).refine((value) => /[\p{L}\p{N}]/u.test(value), "Enter a job title or skill."),
  limit: z.number().int().min(1).max(10).default(5),
}).strict();

export interface VacancySearchResult {
  vacancies: Vacancy[];
  searchUrl: string;
  warnings: string[];
}
