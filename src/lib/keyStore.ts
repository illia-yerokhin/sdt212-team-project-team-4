const KEY_STORAGE_NAME = "job_search_assistant_api_key_v1";
const REMEMBER_STORAGE_NAME = "job_search_assistant_key_remembered_v1";

function getSession(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function getLocal(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function saveKey(key: string, remember: boolean): void {
  const cleanKey = key.trim();
  const session = getSession();
  const local = getLocal();

  try {
    if (remember) {
      if (local) {
        local.setItem(KEY_STORAGE_NAME, cleanKey);
        local.setItem(REMEMBER_STORAGE_NAME, "true");
      }
      if (session) {
        session.removeItem(KEY_STORAGE_NAME);
      }
    } else {
      if (session) {
        session.setItem(KEY_STORAGE_NAME, cleanKey);
      }
      if (local) {
        local.removeItem(KEY_STORAGE_NAME);
        local.removeItem(REMEMBER_STORAGE_NAME);
      }
    }
  } catch {
    // Storage quota or security error: fail gracefully
  }
}

export function getKey(): string | null {
  const session = getSession();
  const local = getLocal();

  try {
    // First check session
    const sessionKey = session?.getItem(KEY_STORAGE_NAME);
    if (sessionKey) return sessionKey;

    // Then check local if remembered
    const localKey = local?.getItem(KEY_STORAGE_NAME);
    if (localKey) return localKey;
  } catch {
    return null;
  }

  return null;
}

export function isKeyRemembered(): boolean {
  const local = getLocal();
  try {
    return local?.getItem(REMEMBER_STORAGE_NAME) === "true";
  } catch {
    return false;
  }
}

export function removeKey(): void {
  const session = getSession();
  const local = getLocal();

  try {
    session?.removeItem(KEY_STORAGE_NAME);
    local?.removeItem(KEY_STORAGE_NAME);
    local?.removeItem(REMEMBER_STORAGE_NAME);
  } catch {
    // Fail gracefully
  }
}

export function maskKey(key: string): string {
  if (!key) return "";
  const trimmed = key.trim();
  if (trimmed.length <= 4) {
    return "••••";
  }
  const last4 = trimmed.slice(-4);
  return `sk-••••••••••••${last4}`;
}
