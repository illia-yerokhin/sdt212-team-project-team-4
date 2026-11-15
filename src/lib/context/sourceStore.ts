import {
  ContextSourceSchema,
  MAX_LIBRARY_SOURCES,
  PROFILE_SOURCE_ID,
  StoredContextSource,
} from "./schema";

export const CONTEXT_STORAGE_KEY = "job_search_assistant_context_v1";

interface ContextState {
  version: 1;
  sources: StoredContextSource[];
  /** conversationId -> attached source ids (may include PROFILE_SOURCE_ID). */
  attachments: Record<string, string[]>;
  shareProfile: boolean;
}

const EMPTY: ContextState = { version: 1, sources: [], attachments: {}, shareProfile: false };

export type NewSource = Omit<StoredContextSource, "id" | "createdAt">;

export type SaveResult = { ok: true; source: StoredContextSource } | { ok: false; error: string };

type Listener = () => void;

/**
 * Library of gathered materials, kept in this browser only and separate from
 * conversations. All content is untrusted; this store only keeps it.
 */
export class SourceStore {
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
        // listener errors must not break the store
      }
    });
  }

  private read(): ContextState {
    const storage = this.storageGetter();
    if (!storage) return clone(EMPTY);
    try {
      const raw = storage.getItem(CONTEXT_STORAGE_KEY);
      if (!raw) return clone(EMPTY);
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return clone(EMPTY);
      const sources = Array.isArray(parsed.sources)
        ? parsed.sources.filter((s: unknown) => ContextSourceSchema.safeParse(s).success)
        : [];
      const ids = new Set<string>(sources.map((s: StoredContextSource) => s.id));
      const attachments: Record<string, string[]> = {};
      if (parsed.attachments && typeof parsed.attachments === "object") {
        for (const [conv, list] of Object.entries(parsed.attachments)) {
          if (Array.isArray(list)) {
            attachments[conv] = list.filter(
              (id): id is string => typeof id === "string" && (ids.has(id) || id === PROFILE_SOURCE_ID)
            );
          }
        }
      }
      return { version: 1, sources, attachments, shareProfile: parsed.shareProfile === true };
    } catch {
      return clone(EMPTY);
    }
  }

  private write(state: ContextState): boolean {
    const storage = this.storageGetter();
    if (!storage) return false;
    try {
      storage.setItem(CONTEXT_STORAGE_KEY, JSON.stringify(state));
      this.emit();
      return true;
    } catch {
      return false;
    }
  }

  list(): StoredContextSource[] {
    return this.read().sources.sort((a, b) => b.createdAt - a.createdAt);
  }

  get(id: string): StoredContextSource | null {
    return this.read().sources.find((s) => s.id === id) ?? null;
  }

  save(input: NewSource): SaveResult {
    const state = this.read();
    if (state.sources.length >= MAX_LIBRARY_SOURCES) {
      return { ok: false, error: `The library holds at most ${MAX_LIBRARY_SOURCES} sources. Delete one first.` };
    }
    const candidate = { ...input, id: newId(), createdAt: Date.now() };
    const parsed = ContextSourceSchema.safeParse(candidate);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid source." };
    }
    state.sources.push(parsed.data);
    if (!this.write(state)) return { ok: false, error: "Browser storage is full or blocked." };
    return { ok: true, source: parsed.data };
  }

  delete(id: string): void {
    const state = this.read();
    state.sources = state.sources.filter((s) => s.id !== id);
    for (const conv of Object.keys(state.attachments)) {
      state.attachments[conv] = state.attachments[conv].filter((x) => x !== id);
    }
    this.write(state);
  }

  getAttached(conversationId: string): string[] {
    return this.read().attachments[conversationId] ?? [];
  }

  setAttached(conversationId: string, sourceId: string, attached: boolean): void {
    const state = this.read();
    const exists = sourceId === PROFILE_SOURCE_ID || state.sources.some((s) => s.id === sourceId);
    if (!exists) return;
    const current = new Set(state.attachments[conversationId] ?? []);
    if (attached) current.add(sourceId);
    else current.delete(sourceId);
    state.attachments[conversationId] = Array.from(current);
    this.write(state);
  }

  /** Removes attachments of a deleted conversation. */
  forgetConversation(conversationId: string): void {
    const state = this.read();
    if (!(conversationId in state.attachments)) return;
    delete state.attachments[conversationId];
    this.write(state);
  }

  getShareProfile(): boolean {
    return this.read().shareProfile;
  }

  setShareProfile(value: boolean): void {
    const state = this.read();
    state.shareProfile = value;
    if (!value) {
      for (const conv of Object.keys(state.attachments)) {
        state.attachments[conv] = state.attachments[conv].filter((x) => x !== PROFILE_SOURCE_ID);
      }
    }
    this.write(state);
  }

  clearAll(): void {
    const storage = this.storageGetter();
    if (!storage) return;
    try {
      storage.removeItem(CONTEXT_STORAGE_KEY);
      this.emit();
    } catch {
      // fail gracefully
    }
  }
}

function clone(state: ContextState): ContextState {
  return { version: 1, sources: [...state.sources], attachments: { ...state.attachments }, shareProfile: state.shareProfile };
}

function newId(): string {
  return `src_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function defaultStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export const sourceStore = new SourceStore();
