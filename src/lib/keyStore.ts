import { getSettings } from "./settings";
import { connectionIdentity } from "./providerConfig";

const RECORD_KEY = "job_search_assistant_connection_key_v2";
const LEGACY_KEY = "job_search_assistant_api_key_v1";
const LEGACY_REMEMBER = "job_search_assistant_key_remembered_v1";
const LEGACY_OWNER = "job_search_assistant_key_owner_v1";

function storage(kind: "sessionStorage" | "localStorage"): Storage | null {
  try { return typeof window === "undefined" ? null : window[kind]; } catch { return null; }
}

function readRecord(store: Storage | null, owner: string): string | null {
  try {
    const raw = store?.getItem(RECORD_KEY);
    if (!raw) return null;
    const record = JSON.parse(raw);
    return record?.owner === owner && typeof record.key === "string" && record.key.trim() ? record.key : null;
  } catch { return null; }
}

function readLegacy(store: Storage | null, owner: string): string | null {
  if (owner !== "openrouter") return null;
  try {
    // Historical unscoped keys belong exclusively to OpenRouter.
    if ((store?.getItem(LEGACY_OWNER) ?? "openrouter") !== "openrouter") return null;
    return store?.getItem(LEGACY_KEY) || null;
  } catch { return null; }
}

function discard(store: Storage | null, keys: string[]) {
  for (const key of keys) { try { store?.removeItem(key); } catch { /* Continue clearing the remaining keys. */ } }
}

export function saveKey(key: string, remember: boolean, owner = connectionIdentity(getSettings().connection)): boolean {
  const cleanKey = key.trim();
  const target = storage(remember ? "localStorage" : "sessionStorage");
  if (!target || !cleanKey) return false;
  try {
    // Credential and owner must commit atomically. Separate writes can leave a
    // newly stored key attributed to the old provider when storage fills up.
    target.setItem(RECORD_KEY, JSON.stringify({ key: cleanKey, owner }));
  } catch { return false; }
  discard(storage(remember ? "sessionStorage" : "localStorage"), [RECORD_KEY]);
  for (const kind of ["sessionStorage", "localStorage"] as const) discard(storage(kind), [LEGACY_KEY, LEGACY_REMEMBER, LEGACY_OWNER]);
  return getKey() === cleanKey;
}

export function getKey(): string | null {
  const owner = connectionIdentity(getSettings().connection);
  const session = storage("sessionStorage");
  const local = storage("localStorage");
  return readRecord(session, owner) ?? readRecord(local, owner) ?? readLegacy(session, owner) ?? readLegacy(local, owner);
}

export function isKeyRemembered(): boolean {
  const owner = connectionIdentity(getSettings().connection);
  if (readRecord(storage("sessionStorage"), owner)) return false;
  return Boolean(readRecord(storage("localStorage"), owner) ?? readLegacy(storage("localStorage"), owner));
}

export function removeKey(): void {
  for (const kind of ["sessionStorage", "localStorage"] as const) discard(storage(kind), [RECORD_KEY, LEGACY_KEY, LEGACY_REMEMBER, LEGACY_OWNER]);
}

export function maskKey(key: string): string {
  if (!key || key.trim().length <= 4) return key ? "••••" : "";
  return `sk-••••••••••••${key.trim().slice(-4)}`;
}
