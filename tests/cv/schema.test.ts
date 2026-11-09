import { describe, it, expect } from "vitest";
import { ProfileSchema, MAX_STRING_LENGTH } from "../../src/lib/cv/schema";
import { createDefaultProfile, createField, createSection, createDefaultEntry } from "../../src/lib/cv/defaults";

describe("CV Profile Schema", () => {
  it("validates a sample valid profile", () => {
    const profile = createDefaultProfile();
    profile.personalInfo.fullName.value = "John Doe";
    const parsed = ProfileSchema.safeParse(profile);
    expect(parsed.success).toBe(true);
  });

  it("fails when full name is empty", () => {
    const profile = createDefaultProfile();
    profile.personalInfo.fullName.value = "   ";
    const parsed = ProfileSchema.safeParse(profile);
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(parsed.error.issues[0].message).toContain("Full name is required");
    }
  });

  it("fails when section type is unknown", () => {
    const profile = createDefaultProfile();
    profile.personalInfo.fullName.value = "Jane Doe";
    const badSection = createSection("work_experience");
    (badSection as any).type = "unknown_type_here";
    profile.sections.push(badSection);

    const parsed = ProfileSchema.safeParse(profile);
    expect(parsed.success).toBe(false);
  });

  it("fails when an entry, section, or field lacks an id", () => {
    const profile = createDefaultProfile();
    profile.personalInfo.fullName.value = "Jane Doe";
    delete (profile.personalInfo.fullName as any).id;

    const parsed = ProfileSchema.safeParse(profile);
    expect(parsed.success).toBe(false);
  });

  it("fails when schemaVersion is invalid or missing", () => {
    const profile = createDefaultProfile();
    profile.personalInfo.fullName.value = "Jane Doe";
    (profile as any).schemaVersion = "2.0.0";

    const parsed = ProfileSchema.safeParse(profile);
    expect(parsed.success).toBe(false);
  });

  it("rejects over-long strings", () => {
    const profile = createDefaultProfile();
    profile.personalInfo.fullName.value = "Jane Doe";
    profile.personalInfo.summary.value = "a".repeat(MAX_STRING_LENGTH + 1);

    const parsed = ProfileSchema.safeParse(profile);
    expect(parsed.success).toBe(false);
  });
});
