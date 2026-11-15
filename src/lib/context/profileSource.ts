import { profileStore } from "../cv/profileStore";
import { redactProfile } from "../cv/redact";
import type { Profile } from "../cv/schema";
import { ContextSource, PROFILE_SOURCE_ID, SOURCE_KIND_LABELS } from "./schema";

/**
 * The CV profile as a virtual source. Computed at use time from the CV creator,
 * always redacted: only `redactProfile(...).textSummary` ever leaves the browser.
 * Never stored in the library.
 */
export function buildProfileSource(profile: Profile | null): ContextSource | null {
  if (!profile || !profile.personalInfo) return null;
  const { textSummary } = redactProfile(profile);
  if (!textSummary.trim()) return null;
  return {
    id: PROFILE_SOURCE_ID,
    kind: "profile",
    title: SOURCE_KIND_LABELS.profile,
    origin: { type: "cv-creator" },
    text: textSummary,
    createdAt: profile.updatedAt ?? Date.now(),
  };
}

export function loadProfileSource(): ContextSource | null {
  try {
    const { profile } = profileStore.load();
    return buildProfileSource(profile);
  } catch {
    return null;
  }
}
