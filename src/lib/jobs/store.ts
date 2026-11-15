import { MAX_SAVED_VACANCIES, Vacancy, VacancySchema } from "./schema";

export const VACANCY_STORAGE_KEY = "job_search_assistant_vacancies_v1";
const LEGACY_STORAGE_KEY = "job_search_assistant_workua_v1";
export const VACANCIES_CHANGED_EVENT = "vacancies-changed";

function browserStorage(): Storage | null {
  try { return typeof window === "undefined" ? null : window.localStorage; }
  catch { return null; }
}

export class VacancyStore {
  constructor(private readonly storage: () => Storage | null = browserStorage) {}

  list(): Vacancy[] {
    try {
      const storage = this.storage();
      const raw = storage?.getItem(VACANCY_STORAGE_KEY) ?? storage?.getItem(LEGACY_STORAGE_KEY);
      if (!raw) return [];
      const data: unknown = JSON.parse(raw);
      if (!Array.isArray(data)) return [];
      const unique = new Map<string, Vacancy>();
      for (const row of data.slice(0, MAX_SAVED_VACANCIES)) {
        const parsed = VacancySchema.safeParse(row);
        if (parsed.success) unique.set(parsed.data.id, parsed.data);
      }
      return [...unique.values()].sort((a, b) => b.fetchedAt - a.fetchedAt);
    } catch { return []; }
  }

  private write(vacancies: Vacancy[]): void {
    const storage = this.storage();
    if (!storage) throw new Error("Browser storage is unavailable. Enable local storage to save vacancies.");
    try { storage.setItem(VACANCY_STORAGE_KEY, JSON.stringify(vacancies)); }
    catch { throw new Error("Vacancies could not be saved. Browser storage may be full or disabled; remove older vacancies and try again."); }
    if (typeof window !== "undefined") window.dispatchEvent(new Event(VACANCIES_CHANGED_EVENT));
  }

  upsert(vacancies: Vacancy[]): number {
    const rows = vacancies.map((row) => VacancySchema.parse(row));
    const all = new Map(this.list().map((row) => [row.id, row]));
    for (const row of rows) all.set(row.id, row);
    if (all.size > MAX_SAVED_VACANCIES) throw new Error(`The collection holds at most ${MAX_SAVED_VACANCIES} vacancies. Remove older entries first.`);
    this.write([...all.values()]);
    return new Set(rows.map((row) => row.id)).size;
  }

  remove(id: string): void { this.write(this.list().filter((row) => row.id !== id)); }
  clear(): void {
    const storage = this.storage();
    if (!storage) throw new Error("Browser storage is unavailable.");
    storage.removeItem(VACANCY_STORAGE_KEY);
    storage.removeItem(LEGACY_STORAGE_KEY);
    if (typeof window !== "undefined") window.dispatchEvent(new Event(VACANCIES_CHANGED_EVENT));
  }
}

export const vacancyStore = new VacancyStore();
