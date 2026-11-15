import type { Vacancy } from "../src/lib/jobs/schema";

export function vacancy(overrides: Partial<Vacancy> = {}): Vacancy {
  return {
    id: "workua:1234567", source: "work.ua", sourceUrl: "https://www.work.ua/jobs/1234567/",
    title: "Python Developer", company: "Example Company", location: "Kyiv", salary: "",
    description: "Build Python APIs using FastAPI and PostgreSQL. Docker experience is required. This is an office role in Kyiv.",
    fetchedAt: 1794697200000, importedManually: false, ...overrides,
  };
}

export class MemoryStorage implements Storage {
  private data = new Map<string, string>();
  get length() { return this.data.size; }
  clear() { this.data.clear(); }
  getItem(key: string) { return this.data.get(key) ?? null; }
  key(index: number) { return [...this.data.keys()][index] ?? null; }
  removeItem(key: string) { this.data.delete(key); }
  setItem(key: string, value: string) { this.data.set(key, value); }
}
