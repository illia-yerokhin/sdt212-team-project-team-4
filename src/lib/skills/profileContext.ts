import { z } from "zod";
import { PersonalInfoSchema, PrivacyFieldSchema, ProfileSchema } from "../cv/schema";
import { redactProfile } from "../cv/redact";

export const MAX_PROFILE_CONTEXT_CHARS = 10000;
const DraftProfileSchema = ProfileSchema.extend({ personalInfo: PersonalInfoSchema.extend({ fullName: PrivacyFieldSchema }) });
const FIELD_NAMES = ["title", "organization", "location", "startDate", "endDate", "description"] as const;

export const ProfessionalProfileSchema = z.object({
  updatedAt: z.number().nonnegative(),
  evidence: z.array(z.object({
    ref: z.string().regex(/^cv\.(?:summary|sections\[\d+\]\.entries\[\d+\]\.(?:title|organization|location|startDate|endDate|description))$/),
    label: z.string().min(1).max(200), text: z.string().min(1).max(3000),
  }).strict()).min(1).max(150),
}).strict().refine((profile) => JSON.stringify(profile).length <= MAX_PROFILE_CONTEXT_CHARS, "The professional CV context exceeds its size limit.");

export type ProfessionalProfile = z.infer<typeof ProfessionalProfileSchema>;

/** Build evidence only; contact fields and the placeholder mapping never leave this function. */
export function prepareProfessionalProfile(input: unknown): ProfessionalProfile {
  const parsed = DraftProfileSchema.safeParse(input);
  if (!parsed.success) throw new Error("Your saved CV could not be read. Open the CV builder and check its fields.");
  const profile = parsed.data;
  const protectedValues = new Set(Object.values(redactProfile(profile).mapping));
  for (const field of [profile.personalInfo.fullName, profile.personalInfo.email, profile.personalInfo.phone, ...profile.personalInfo.links]) {
    if (field.value.trim()) protectedValues.add(field.value.trim());
  }
  // Private sections are omitted as a whole. Protect their values if repeated elsewhere.
  for (const section of profile.sections.filter((section) => section.isPrivate)) {
    protectedValues.add(section.title);
    for (const entry of section.entries) for (const key of FIELD_NAMES) {
      const value = entry[key]?.value.trim();
      if (value) protectedValues.add(value);
    }
  }
  const patterns = [...protectedValues].filter(Boolean).sort((a, b) => b.length - a.length).map((value) => {
    const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const left = /^[\p{L}\p{N}]/u.test(value) ? "(?<![\\p{L}\\p{N}])" : "";
    const right = /[\p{L}\p{N}]$/u.test(value) ? "(?![\\p{L}\\p{N}])" : "";
    return new RegExp(`${left}${escaped}${right}`, "giu");
  });
  const sanitize = (value: string) => {
    let result = value.trim();
    for (const pattern of patterns) result = result.replace(pattern, "[Private]");
    return result.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[Contact omitted]");
  };
  const evidence: ProfessionalProfile["evidence"] = [];
  const add = (ref: string, label: string, text: string) => {
    const safeText = sanitize(text);
    if (safeText.replace(/\[(?:Private|Contact omitted)\]/g, "").trim()) evidence.push({ ref, label: sanitize(label), text: safeText });
  };
  if (!profile.personalInfo.summary.isPrivate) add("cv.summary", "Professional summary", profile.personalInfo.summary.value);
  profile.sections.forEach((section, sectionIndex) => {
    if (section.isPrivate) return;
    section.entries.forEach((entry, entryIndex) => {
      for (const key of FIELD_NAMES) {
        const field = entry[key];
        if (field && !field.isPrivate) add(`cv.sections[${sectionIndex}].entries[${entryIndex}].${key}`, `${section.title} / entry ${entryIndex + 1} / ${key}`, field.value);
      }
    });
  });
  if (!evidence.length) throw new Error("Your CV has no visible professional evidence. Add a summary, experience, education or skills, or review its privacy settings.");
  const result = ProfessionalProfileSchema.safeParse({ updatedAt: profile.updatedAt, evidence });
  if (!result.success) throw new Error("The visible professional CV is too large for this skill. Shorten its public sections and try again; no content was sent.");
  return result.data;
}
