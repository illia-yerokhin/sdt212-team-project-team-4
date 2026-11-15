import { z } from "zod";
import { VacancySchema, VacancySearchResult, VacancySearchSchema } from "./schema";

const SearchResponseSchema = z.object({
  vacancies: z.array(VacancySchema.refine((job) => job.source === "dou.ua")).max(10),
  searchUrl: z.string().url().refine((value) => { const url = new URL(value); return url.origin === "https://jobs.dou.ua" && url.pathname === "/vacancies/"; }),
  warnings: z.array(z.string().max(1000)).max(30),
});

export async function fetchDouVacancies(input: unknown, signal?: AbortSignal): Promise<VacancySearchResult> {
  const args = VacancySearchSchema.parse(input);
  const response = await fetch("/api/jobs/dou", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(args), signal,
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(typeof body?.error === "string" ? body.error : "DOU search failed. Please try again later.");
  const parsed = SearchResponseSchema.safeParse(body);
  if (!parsed.success) throw new Error("The server returned invalid vacancy data. Nothing was saved.");
  return parsed.data;
}
