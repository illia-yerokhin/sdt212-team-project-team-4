import type { Vacancy } from "../jobs/schema";

export interface VacancyFragment {
  chunkId: string;
  sourceId: string;
  title: string;
  sourceUrl: string;
  company: string;
  location: string;
  salary: string;
  fetchedAt: number;
  importedManually: boolean;
  text: string;
}

export interface RetrievalResult {
  status: "found" | "not_found";
  collectionSize: number;
  fragments: VacancyFragment[];
}

// Keep punctuation inside technology names (C++, C#, Node.js) and Unicode words.
const STOP_WORDS = new Set("a an the is are to of in for and or with what which show find me jobs job vacancies vacancy about these those this them please знайди вакансії вакансии які яких де для мне покажи работа робота".split(" "));

export function tokenize(text: string): string[] {
  return (text.normalize("NFKC").toLowerCase().match(/[\p{L}\p{N}]+(?:[.+#][\p{L}\p{N}]+|[+#]+)*/gu) ?? [])
    .filter((word) => !STOP_WORDS.has(word));
}

export function chunkVacancy(job: Vacancy): VacancyFragment[] {
  // Fixed windows preserve every character, even in long unbroken paragraphs.
  const fragments: VacancyFragment[] = [];
  for (let start = 0, index = 0; start < job.description.length; start += 700, index++) {
    const text = job.description.slice(start, start + 850).trim();
    if (!text) continue;
    fragments.push({
      chunkId: `${job.id}:${index}`, sourceId: job.id, title: job.title,
      sourceUrl: job.sourceUrl, company: job.company, location: job.location,
      salary: job.salary, fetchedAt: job.fetchedAt, importedManually: job.importedManually, text,
    });
  }
  return fragments;
}

export function searchVacancies(jobs: Vacancy[], query: string, options: { topK?: number; sourceIds?: string[] } = {}): RetrievalResult {
  const topK = Math.min(5, Math.max(1, options.topK ?? 4));
  const selected = options.sourceIds?.length ? jobs.filter((job) => options.sourceIds!.includes(job.id)) : jobs;
  const fragments = selected.flatMap(chunkVacancy);
  const terms = [...new Set(tokenize(query))];
  if (!fragments.length || !terms.length) return { status: "not_found", collectionSize: jobs.length, fragments: [] };
  const documentFrequency = new Map<string, number>();
  const documents = fragments.map((fragment) => {
    const words = tokenize(`${fragment.title} ${fragment.title} ${fragment.company} ${fragment.location} ${fragment.salary} ${fragment.text}`);
    const frequencies = new Map<string, number>();
    for (const word of words) frequencies.set(word, (frequencies.get(word) ?? 0) + 1);
    for (const word of frequencies.keys()) documentFrequency.set(word, (documentFrequency.get(word) ?? 0) + 1);
    return { length: words.length, frequencies };
  });
  const averageLength = documents.reduce((sum, document) => sum + document.length, 0) / documents.length || 1;
  const ranked = fragments.map((fragment, index) => {
    const document = documents[index];
    let score = 0;
    for (const term of terms) {
      const frequency = document.frequencies.get(term) ?? 0;
      if (!frequency) continue;
      const df = documentFrequency.get(term) ?? 0;
      const idf = Math.log(1 + (documents.length - df + 0.5) / (df + 0.5));
      score += idf * frequency * 2.2 / (frequency + 1.2 * (0.25 + 0.75 * document.length / averageLength));
    }
    return { fragment, score };
  }).filter((hit) => hit.score > 0).sort((a, b) => b.score - a.score);
  // Prefer coverage of different vacancies before additional passages from one job.
  const seen = new Set<string>();
  const diverse = ranked.filter(({ fragment }) => {
    if (seen.has(fragment.sourceId)) return false;
    seen.add(fragment.sourceId);
    return true;
  });
  const first = new Set(diverse.map(({ fragment }) => fragment.chunkId));
  const hits = [...diverse, ...ranked.filter(({ fragment }) => !first.has(fragment.chunkId))].slice(0, topK);
  return { status: hits.length ? "found" : "not_found", collectionSize: jobs.length, fragments: hits.map(({ fragment }) => fragment) };
}
