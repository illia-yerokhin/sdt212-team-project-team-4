import { Profile, CvSection, CvEntry, PrivacyField } from "./schema";

export interface RedactionResult {
  redactedProfile: Profile;
  textSummary: string;
  mapping: Record<string, string>; // placeholder -> original value
}

function escapeRegExp(string: string): string {
  return string.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function redactProfile(profile: Profile): RedactionResult {
  const valueToPlaceholder = new Map<string, string>();
  const mapping: Record<string, string> = {};

  let companyCounter = 1;
  let sectionCounter = 1;
  const fieldCounters: Record<string, number> = {};

  const nextFieldPlaceholder = (fieldName: string): string => {
    const index = (fieldCounters[fieldName] ?? 0) + 1;
    fieldCounters[fieldName] = index;
    return `{${fieldName}_${index}}`;
  };
  const sectionNamePrefix = (title: string): string =>
    title
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, "_")
      .replace(/^_+|_+$/g, "");

  // Helper to register a private value and get/create its placeholder
  const registerPrivateValue = (
    value: string,
    preferredPlaceholder?: string,
    fieldName = "field"
  ): string => {
    const trimmed = value.trim();
    if (!trimmed) return "";

    const lowerKey = trimmed.toLowerCase();
    if (valueToPlaceholder.has(lowerKey)) {
      return valueToPlaceholder.get(lowerKey)!;
    }

    const placeholder = preferredPlaceholder ?? nextFieldPlaceholder(fieldName);

    valueToPlaceholder.set(lowerKey, placeholder);
    mapping[placeholder] = trimmed;
    return placeholder;
  };

  const pi = profile.personalInfo;
  const redactField = (
    field: PrivacyField,
    preferredPlaceholder?: string,
    fieldName = "field"
  ): PrivacyField => ({
    ...field,
    value:
      field.isPrivate && field.value.trim()
        ? registerPrivateValue(field.value, preferredPlaceholder, fieldName)
        : field.value,
  });

  const redactedPersonalInfo = {
    fullName: redactField(pi.fullName, "{full_name}"),
    email: redactField(pi.email, "{email}"),
    phone: redactField(pi.phone, "{phone_number}"),
    city: redactField(pi.city, "{city}"),
    country: redactField(pi.country, "{country}"),
    links: pi.links.map((link, index) => redactField(link, `{link_${index + 1}}`)),
    summary: redactField(pi.summary, undefined, "summary"),
  };

  const redactedSections: CvSection[] = [];

  for (const sec of profile.sections) {
    const customPrefix = sec.type === "custom" ? sectionNamePrefix(sec.title) : "";
    const scopedFieldName = (fieldName: string) =>
      customPrefix ? `${customPrefix}_${fieldName}` : fieldName;

    if (sec.isPrivate) {
      const secPlaceholder =
        registerPrivateValue(
          sec.title,
          customPrefix
            ? `{section_${customPrefix}_${sectionCounter++}}`
            : `{section_${sectionCounter++}}`
        ) || sec.title;
      redactedSections.push({
        id: sec.id,
        type: sec.type,
        title: secPlaceholder,
        isPrivate: true,
        entries: [
          {
            id: `${sec.id}_placeholder`,
            title: { id: `${sec.id}_t`, value: "[Private Section]", isPrivate: true },
          },
        ],
      });
      continue;
    }

    const newEntries: CvEntry[] = sec.entries.map((entry) => {
      const organizationPlaceholder =
        entry.organization?.isPrivate && entry.organization.value.trim()
          ? customPrefix
            ? nextFieldPlaceholder(`${customPrefix}_company`)
            : `{company_${companyCounter++}}`
          : undefined;
      return {
        id: entry.id,
        title: redactField(entry.title, undefined, scopedFieldName("job_title")),
        organization: entry.organization
          ? redactField(
              entry.organization,
              organizationPlaceholder,
              scopedFieldName("company")
            )
          : undefined,
        location: entry.location
          ? redactField(entry.location, undefined, scopedFieldName("location"))
          : undefined,
        startDate: entry.startDate
          ? redactField(entry.startDate, undefined, scopedFieldName("start_date"))
          : undefined,
        endDate: entry.endDate
          ? redactField(entry.endDate, undefined, scopedFieldName("end_date"))
          : undefined,
        description: entry.description
          ? redactField(entry.description, undefined, scopedFieldName("description"))
          : undefined,
      };
    });

    redactedSections.push({
      id: sec.id,
      type: sec.type,
      title: sec.title,
      isPrivate: false,
      entries: newEntries,
    });
  }

  const redactedProfile: Profile = {
    schemaVersion: "1.0.0",
    personalInfo: redactedPersonalInfo,
    sections: redactedSections,
    updatedAt: profile.updatedAt,
  };

  // Build readable text summary of what the AI receives
  const lines: string[] = [];
  lines.push(`Candidate: ${redactedPersonalInfo.fullName.value || "[Unnamed]"}`);
  if (redactedPersonalInfo.email.value) lines.push(`Email: ${redactedPersonalInfo.email.value}`);
  if (redactedPersonalInfo.phone.value) lines.push(`Phone: ${redactedPersonalInfo.phone.value}`);
  if (redactedPersonalInfo.city.value || redactedPersonalInfo.country.value) {
    lines.push(`Location: ${[redactedPersonalInfo.city.value, redactedPersonalInfo.country.value].filter(Boolean).join(", ")}`);
  }
  if (redactedPersonalInfo.summary.value) {
    lines.push(`\nSummary:\n${redactedPersonalInfo.summary.value}`);
  }

  for (const s of redactedSections) {
    lines.push(`\n## ${s.title}`);
    if (s.isPrivate) {
      lines.push("[Details hidden by user privacy settings]");
      continue;
    }
    for (const e of s.entries) {
      const headingParts = [e.title.value, e.organization?.value].filter(Boolean);
      lines.push(`- ${headingParts.join(" at ")}`);
      if (e.startDate?.value || e.endDate?.value) {
        lines.push(`  Period: ${[e.startDate?.value, e.endDate?.value].filter(Boolean).join(" - ")}`);
      }
      if (e.location?.value) {
        lines.push(`  Location: ${e.location.value}`);
      }
      if (e.description?.value) {
        lines.push(`  Description: ${e.description.value}`);
      }
    }
  }

  return {
    redactedProfile,
    textSummary: lines.join("\n"),
    mapping,
  };
}

export function restorePlaceholders(text: string, mapping: Record<string, string>): string {
  if (!text || !mapping) return text;

  let restored = text;
  for (const [placeholder, original] of Object.entries(mapping)) {
    // Replace all occurrences of placeholder
    const escapedPlaceholder = escapeRegExp(placeholder);
    const regex = new RegExp(escapedPlaceholder, "g");
    restored = restored.replace(regex, original);
  }

  return restored;
}
