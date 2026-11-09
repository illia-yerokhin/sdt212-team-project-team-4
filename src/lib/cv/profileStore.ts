import { Profile, ProfileSchema } from "./schema";

export const CV_STORAGE_KEY = "job_search_assistant_cv_profile_v1";

export interface LoadProfileResult {
  profile: Profile | null;
  isCorrupted: boolean;
}

export class ProfileStore {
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

  save(profile: Profile): boolean {
    const storage = this.getStorage();
    if (!storage) return false;

    try {
      const serialized = JSON.stringify(profile);
      storage.setItem(CV_STORAGE_KEY, serialized);
      return true;
    } catch {
      // Storage full, quota exceeded, or disabled
      return false;
    }
  }

  load(): LoadProfileResult {
    const storage = this.getStorage();
    if (!storage) {
      return { profile: null, isCorrupted: false };
    }

    try {
      const raw = storage.getItem(CV_STORAGE_KEY);
      if (!raw) {
        return { profile: null, isCorrupted: false };
      }

      let parsed: any;
      try {
        parsed = JSON.parse(raw);
      } catch {
        return { profile: null, isCorrupted: true };
      }

      // Basic sanity check: must be object
      if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
        return { profile: null, isCorrupted: true };
      }

      // Check schema structure
      if (parsed.schemaVersion !== "1.0.0" || !parsed.personalInfo || !Array.isArray(parsed.sections)) {
        return { profile: null, isCorrupted: true };
      }

      return { profile: parsed as Profile, isCorrupted: false };
    } catch {
      return { profile: null, isCorrupted: true };
    }
  }

  delete(): boolean {
    const storage = this.getStorage();
    if (!storage) return false;

    try {
      storage.removeItem(CV_STORAGE_KEY);
      return true;
    } catch {
      return false;
    }
  }
}

export const profileStore = new ProfileStore();
