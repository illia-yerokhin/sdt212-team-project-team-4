import { Profile, CvSection, CvEntry, PrivacyField, SectionType } from "./schema";

export function generateId(prefix = "id"): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
}

export function createField(value = "", isPrivate = false, id?: string): PrivacyField {
  return {
    id: id || generateId("f"),
    value,
    isPrivate,
  };
}

export const BUILTIN_SECTION_DEFINITIONS: Array<{ type: SectionType; title: string; defaultPrivate: boolean }> = [
  { type: "work_experience", title: "Work Experience", defaultPrivate: false },
  { type: "education", title: "Education and Training", defaultPrivate: false },
  { type: "skills", title: "Skills and Languages", defaultPrivate: false },
  { type: "awards", title: "Awards and Certifications", defaultPrivate: false },
  { type: "custom", title: "Custom Section", defaultPrivate: false },
];

export function createDefaultEntry(): CvEntry {
  return {
    id: generateId("entry"),
    title: createField("", false),
    organization: createField("", false),
    location: createField("", false),
    startDate: createField("", false),
    endDate: createField("", false),
    description: createField("", false),
  };
}

export function createSection(type: SectionType, customTitle?: string): CvSection {
  const definition = BUILTIN_SECTION_DEFINITIONS.find((d) => d.type === type);
  const title = customTitle || definition?.title || "New Section";
  return {
    id: generateId("sec"),
    type,
    title,
    isPrivate: false,
    entries: [createDefaultEntry()],
  };
}

export function createDefaultProfile(): Profile {
  return {
    schemaVersion: "1.0.0",
    personalInfo: {
      // Personal information fields are private by default per AC-7
      fullName: createField("", true, "pi_fullname"),
      email: createField("", true, "pi_email"),
      phone: createField("", true, "pi_phone"),
      city: createField("", true, "pi_city"),
      country: createField("", true, "pi_country"),
      links: [],
      summary: createField("", false, "pi_summary"),
    },
    sections: [
      createSection("work_experience"),
      createSection("education"),
      createSection("skills"),
    ],
    updatedAt: Date.now(),
  };
}
