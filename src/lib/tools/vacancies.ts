import { z } from "zod";
import { fetchDouVacancies } from "../jobs/client";
import { VacancySearchSchema } from "../jobs/schema";
import { vacancyStore } from "../jobs/store";
import { searchVacancies } from "../rag/search";
import type { ToolDefinition } from "./registry";

export const searchDouTool: ToolDefinition = {
  name: "search_dou_vacancies",
  description: "Automatically search DOU's public vacancies RSS feed and save descriptions to the browser's RAG collection. Requires approval before saving local data. Use a concise job title or technology. No extension, account or manual copying is needed.",
  parameters: VacancySearchSchema,
  jsonSchema: { type: "object", properties: {
    query: { type: "string", minLength: 2, maxLength: 100 },
    limit: { type: "integer", minimum: 1, maximum: 10, default: 5 },
  }, required: ["query"], additionalProperties: false },
  risk: "write", runsOn: "client",
  execute: async (args, context) => {
    const result = await fetchDouVacancies(args, context?.signal);
    if (context?.signal?.aborted) throw new DOMException("Search cancelled.", "AbortError");
    if (result.vacancies.length) vacancyStore.upsert(result.vacancies);
    return { savedCount: result.vacancies.length, searchUrl: result.searchUrl, warnings: result.warnings, ...searchVacancies(result.vacancies, args.query, { topK: 5 }) };
  },
};

const MaterialsSchema = z.object({
  query: z.string().trim().min(1).max(500),
  sourceIds: z.array(z.string().regex(/^(?:dou|workua):\d+$/)).max(10).optional(),
  topK: z.number().int().min(1).max(5).default(4),
}).strict();

export const searchVacancyMaterialsTool: ToolDefinition = {
  name: "search_vacancy_materials",
  description: "Search locally indexed vacancy descriptions for requirements, duties, salary or conditions. Returns verbatim passages with source URLs, or not_found. Use sourceIds to focus on a cited vacancy. This local search does not confirm current job availability.",
  parameters: MaterialsSchema,
  jsonSchema: { type: "object", properties: {
    query: { type: "string", minLength: 1, maxLength: 500 },
    sourceIds: { type: "array", items: { type: "string", pattern: "^(dou|workua):\\d+$" }, maxItems: 10 },
    topK: { type: "integer", minimum: 1, maximum: 5, default: 4 },
  }, required: ["query"], additionalProperties: false },
  risk: "read", runsOn: "client",
  execute: (args, context) => searchVacancies(vacancyStore.list(), args.query, { ...args, ...(context?.careerTask ? { sourceIds: [context.careerTask.vacancy.id] } : {}) }),
};
