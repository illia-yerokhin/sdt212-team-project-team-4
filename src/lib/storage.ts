import { Conversation } from "./types";

export interface StorageAdapter {
  list(): Promise<Conversation[]> | Conversation[];
  get(id: string): Promise<Conversation | null> | Conversation | null;
  save(conversation: Conversation): Promise<void> | void;
  delete(id: string): Promise<void> | void;
  clearAll(): Promise<void> | void;
}

const STORAGE_KEY = "job_search_assistant_conversations_v1";

export class LocalStorageAdapter implements StorageAdapter {
  private getStorage(): Storage | null {
    if (typeof window === "undefined") {
      return null;
    }
    try {
      return window.localStorage;
    } catch {
      return null;
    }
  }

  private readAll(): Record<string, Conversation> {
    const storage = this.getStorage();
    if (!storage) return {};

    try {
      const raw = storage.getItem(STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
        return {};
      }
      return parsed;
    } catch {
      // Corrupted JSON or unparseable: return empty object, do not crash
      return {};
    }
  }

  private writeAll(data: Record<string, Conversation>): void {
    const storage = this.getStorage();
    if (!storage) return;

    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Storage quota exceeded or disabled: fail gracefully
    }
  }

  list(): Conversation[] {
    const data = this.readAll();
    return Object.values(data).sort((a, b) => b.updatedAt - a.updatedAt);
  }

  get(id: string): Conversation | null {
    const data = this.readAll();
    return data[id] || null;
  }

  save(conversation: Conversation): void {
    const data = this.readAll();
    data[conversation.id] = conversation;
    this.writeAll(data);
  }

  delete(id: string): void {
    const data = this.readAll();
    if (data[id]) {
      delete data[id];
      this.writeAll(data);
    }
  }

  clearAll(): void {
    const storage = this.getStorage();
    if (!storage) return;
    try {
      storage.removeItem(STORAGE_KEY);
    } catch {
      // Fail gracefully
    }
  }
}

export const conversationStorage: StorageAdapter = new LocalStorageAdapter();
