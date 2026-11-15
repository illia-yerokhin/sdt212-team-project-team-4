import { MAX_ANSWER_CHARS, Quiz, QuizResult, QuizStatus } from "./schema";

export const QUIZ_STORAGE_KEY = "job_search_assistant_quizzes_v1";
const MAX_STORED_QUIZZES = 100;

type Listener = () => void;

/** Quizzes, draft answers and results, in this browser only, separate from conversations. */
export class QuizStore {
  private listeners = new Set<Listener>();

  constructor(private storageGetter: () => Storage | null = defaultStorage) {}

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit() {
    this.listeners.forEach((l) => {
      try {
        l();
      } catch {
        // ignore listener errors
      }
    });
  }

  private readAll(): Record<string, Quiz> {
    const storage = this.storageGetter();
    if (!storage) return {};
    try {
      const raw = storage.getItem(QUIZ_STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
      const out: Record<string, Quiz> = {};
      for (const [id, q] of Object.entries(parsed)) {
        if (isQuizLike(q)) out[id] = q as Quiz;
      }
      return out;
    } catch {
      return {};
    }
  }

  private writeAll(data: Record<string, Quiz>): boolean {
    const storage = this.storageGetter();
    if (!storage) return false;
    try {
      // Keep the newest quizzes if the store grows too large.
      const entries = Object.entries(data).sort((a, b) => b[1].createdAt - a[1].createdAt).slice(0, MAX_STORED_QUIZZES);
      storage.setItem(QUIZ_STORAGE_KEY, JSON.stringify(Object.fromEntries(entries)));
      this.emit();
      return true;
    } catch {
      return false;
    }
  }

  get(id: string): Quiz | null {
    return this.readAll()[id] ?? null;
  }

  list(): Quiz[] {
    return Object.values(this.readAll()).sort((a, b) => b.createdAt - a.createdAt);
  }

  save(quiz: Quiz): boolean {
    const all = this.readAll();
    all[quiz.id] = quiz;
    return this.writeAll(all);
  }

  private update(id: string, fn: (q: Quiz) => Quiz | null): Quiz | null {
    const all = this.readAll();
    const current = all[id];
    if (!current) return null;
    const next = fn(current);
    if (!next) return current;
    all[id] = next;
    this.writeAll(all);
    return next;
  }

  setAnswer(id: string, questionId: string, answer: string): Quiz | null {
    return this.update(id, (q) => {
      if (q.status !== "open" && q.status !== "offered") return null; // locked after submit
      if (!q.questions.some((x) => x.id === questionId)) return null;
      return { ...q, status: "open", answers: { ...q.answers, [questionId]: answer.slice(0, MAX_ANSWER_CHARS) } };
    });
  }

  setStatus(id: string, status: QuizStatus, error?: string): Quiz | null {
    return this.update(id, (q) => ({
      ...q,
      status,
      error,
      submittedAt: status === "submitted" ? Date.now() : q.submittedAt,
    }));
  }

  saveResult(id: string, result: QuizResult): Quiz | null {
    return this.update(id, (q) => ({ ...q, status: "evaluated", result, error: undefined }));
  }

  deleteByConversation(conversationId: string): void {
    const all = this.readAll();
    let changed = false;
    for (const [id, q] of Object.entries(all)) {
      if (q.conversationId === conversationId) {
        delete all[id];
        changed = true;
      }
    }
    if (changed) this.writeAll(all);
  }

  clearAll(): void {
    const storage = this.storageGetter();
    if (!storage) return;
    try {
      storage.removeItem(QUIZ_STORAGE_KEY);
      this.emit();
    } catch {
      // fail gracefully
    }
  }
}

function isQuizLike(q: unknown): boolean {
  if (!q || typeof q !== "object") return false;
  const x = q as Record<string, unknown>;
  return (
    typeof x.id === "string" &&
    typeof x.conversationId === "string" &&
    typeof x.title === "string" &&
    Array.isArray(x.questions) &&
    typeof x.status === "string" &&
    !!x.answers &&
    typeof x.answers === "object" &&
    typeof x.createdAt === "number"
  );
}

function defaultStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export const quizStore = new QuizStore();
