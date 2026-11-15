import { loadProfileSource } from "./profileSource";
import {
  ContextBlockItem,
  ContextSource,
  MAX_CONTEXT_CHARS,
  PROFILE_SOURCE_ID,
  SourceMeta,
  toMeta,
} from "./schema";
import { SourceStore, sourceStore as defaultStore } from "./sourceStore";

export interface ContextDeps {
  store: SourceStore;
  loadProfile: () => ContextSource | null;
}

const defaultDeps: ContextDeps = { store: defaultStore, loadProfile: loadProfileSource };

/** Library sources plus the profile when the user shares it. */
export function listAvailableSources(deps: ContextDeps = defaultDeps): ContextSource[] {
  const list: ContextSource[] = deps.store.list();
  if (deps.store.getShareProfile()) {
    const profile = deps.loadProfile();
    if (profile) list.unshift(profile);
  }
  return list;
}

export function getAvailableSource(id: string, deps: ContextDeps = defaultDeps): ContextSource | null {
  if (id === PROFILE_SOURCE_ID) {
    return deps.store.getShareProfile() ? deps.loadProfile() : null;
  }
  return deps.store.get(id);
}

/**
 * What the agent may read without asking: sources attached to this conversation,
 * and the profile when the user shares it. Other library items need the user's
 * approval first (request_source_access).
 */
export function getReadableSource(
  id: string,
  conversationId: string | undefined,
  deps: ContextDeps = defaultDeps
): ContextSource | null {
  if (id === PROFILE_SOURCE_ID) return getAvailableSource(id, deps);
  if (!conversationId || !deps.store.getAttached(conversationId).includes(id)) return null;
  return deps.store.get(id);
}

export function listSourceMeta(conversationId: string | undefined, deps: ContextDeps = defaultDeps): SourceMeta[] {
  const attached = new Set(conversationId ? deps.store.getAttached(conversationId) : []);
  return listAvailableSources(deps).map((s) => toMeta(s, attached.has(s.id)));
}

export interface AttachedBlockResult {
  items: ContextBlockItem[];
  totalChars: number;
  overBudget: boolean;
}

/** Attached sources for a conversation, in the shape /api/chat accepts. */
export function buildAttachedBlock(conversationId: string, deps: ContextDeps = defaultDeps): AttachedBlockResult {
  const items: ContextBlockItem[] = [];
  for (const id of deps.store.getAttached(conversationId)) {
    const src = getAvailableSource(id, deps);
    if (!src) continue;
    items.push({ id: src.id, title: src.title, kind: src.kind, text: src.text });
  }
  const totalChars = items.reduce((n, i) => n + i.text.length, 0);
  return { items, totalChars, overBudget: totalChars > MAX_CONTEXT_CHARS };
}
