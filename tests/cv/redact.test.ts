import { describe, it, expect } from "vitest";
import { redactProfile, restorePlaceholders } from "../../src/lib/cv/redact";
import { createDefaultProfile, createSection, createDefaultEntry, createField } from "../../src/lib/cv/defaults";

describe("CV Redaction and Restore", () => {
  it("replaces private fields with placeholders and leaves public fields unchanged", () => {
    const profile = createDefaultProfile();
    profile.personalInfo.fullName = createField("John Doe", true);
    profile.personalInfo.email = createField("john@example.com", true);
    profile.personalInfo.summary = createField("I worked at Meta as engineer.", false);

    const workSec = createSection("work_experience");
    const entry1 = createDefaultEntry();
    entry1.title = createField("Senior Engineer", false);
    entry1.organization = createField("Microsoft", true); // private
    entry1.description = createField("Led development at Microsoft using modern stack.", false);

    const entry2 = createDefaultEntry();
    entry2.title = createField("Staff Engineer", false);
    entry2.organization = createField("Meta", false); // public
    entry2.description = createField("Architecture at Meta.", false);

    workSec.entries = [entry1, entry2];
    profile.sections = [workSec];

    const { redactedProfile, textSummary, mapping } = redactProfile(profile);

    // Microsoft should be redacted
    expect(redactedProfile.personalInfo.fullName.value).toBe("{full_name}");
    expect(redactedProfile.personalInfo.email.value).toBe("{email}");
    expect(redactedProfile.sections[0].entries[0].organization?.value).toBe("{company_1}");
    expect(redactedProfile.sections[0].entries[0].description?.value).toContain("Microsoft");
    expect(redactedProfile.sections[0].entries[0].description?.value).not.toContain("{company_1}");

    // Meta was public, so it must stay Meta
    expect(redactedProfile.sections[0].entries[1].organization?.value).toBe("Meta");
    expect(redactedProfile.sections[0].entries[1].description?.value).toContain("Meta");

    // Mapping contains original values
    expect(mapping["{full_name}"]).toBe("John Doe");
    expect(mapping["{company_1}"]).toBe("Microsoft");
  });

  it("assigns the exact same placeholder to repeated identical private values", () => {
    const profile = createDefaultProfile();
    profile.personalInfo.fullName = createField("Alice Smith", true);

    const workSec = createSection("work_experience");
    const e1 = createDefaultEntry();
    e1.organization = createField("Stripe", true);

    const e2 = createDefaultEntry();
    e2.organization = createField("Stripe", true);

    workSec.entries = [e1, e2];
    profile.sections = [workSec];

    const { redactedProfile } = redactProfile(profile);
    const p1 = redactedProfile.sections[0].entries[0].organization?.value;
    const p2 = redactedProfile.sections[0].entries[1].organization?.value;

    expect(p1).toBe(p2);
  });

  it("replaces a whole private section with a single placeholder", () => {
    const profile = createDefaultProfile();
    profile.personalInfo.fullName = createField("Bob", false);

    const awardsSec = createSection("awards");
    awardsSec.isPrivate = true;
    awardsSec.entries = [createDefaultEntry(), createDefaultEntry()];

    profile.sections = [awardsSec];

    const { redactedProfile, textSummary } = redactProfile(profile);
    expect(redactedProfile.sections[0].title).toBe("{section_1}");
    expect(redactedProfile.sections[0].isPrivate).toBe(true);
    expect(textSummary).toContain("{section_1}");
    expect(textSummary).toContain("[Details hidden by user privacy settings]");
  });

  it("redacts only the private field and leaves matching text in other fields unchanged", () => {
    const profile = createDefaultProfile();
    profile.personalInfo.fullName = createField("Alice", false);

    const workSec = createSection("work_experience");
    const e = createDefaultEntry();
    e.organization = createField("Meta", true); // private
    e.description = createField("Worked at Meta analyzing metadata and metrics.", false);
    workSec.entries = [e];
    profile.sections = [workSec];

    const { redactedProfile } = redactProfile(profile);
    const desc = redactedProfile.sections[0].entries[0].description?.value;

    expect(redactedProfile.sections[0].entries[0].organization?.value).toBe("{company_1}");
    expect(desc).toBe("Worked at Meta analyzing metadata and metrics.");
  });

  it("leaves differently-cased matches in other fields unchanged", () => {
    const profile = createDefaultProfile();
    profile.personalInfo.fullName = createField("Alice", false);

    const workSec = createSection("work_experience");
    const e = createDefaultEntry();
    e.organization = createField("Google", true);
    e.description = createField("Joined google in 2020. GOOGLE was great.", false);
    workSec.entries = [e];
    profile.sections = [workSec];

    const { redactedProfile } = redactProfile(profile);
    const desc = redactedProfile.sections[0].entries[0].description?.value;

    expect(redactedProfile.sections[0].entries[0].organization?.value).toBe("{company_1}");
    expect(desc).toBe("Joined google in 2020. GOOGLE was great.");
  });

  it("redacts private values that start or end with special characters", () => {
    const profile = createDefaultProfile();
    profile.personalInfo.fullName = createField("Alice", false);
    profile.personalInfo.phone = createField("+4412345678", true);

    const workSec = createSection("work_experience");
    const entry = createDefaultEntry();
    entry.organization = createField("#Acme Inc.!", true);
    entry.description = createField(
      "Call +4412345678 or #Acme Inc.! for more information.",
      false
    );
    workSec.entries = [entry];
    profile.sections = [workSec];

    const { redactedProfile } = redactProfile(profile);

    expect(redactedProfile.personalInfo.phone.value).toBe("{phone_number}");
    expect(redactedProfile.sections[0].entries[0].organization?.value).toBe("{company_1}");
    expect(redactedProfile.sections[0].entries[0].description?.value).toBe(
      "Call +4412345678 or #Acme Inc.! for more information."
    );
  });

  it("uses field names in private date and location placeholders", () => {
    const profile = createDefaultProfile();
    profile.personalInfo.fullName = createField("Alice", false);

    const education = createSection("education");
    const entry = createDefaultEntry();
    entry.location = createField("Kyiv", true);
    entry.startDate = createField("2020", true);
    entry.endDate = createField("2024", true);
    education.entries = [entry];
    profile.sections = [education];

    const { redactedProfile, mapping } = redactProfile(profile);
    const redactedEntry = redactedProfile.sections[0].entries[0];

    expect(redactedEntry.location?.value).toBe("{location_1}");
    expect(redactedEntry.startDate?.value).toBe("{start_date_1}");
    expect(redactedEntry.endDate?.value).toBe("{end_date_1}");
    expect(mapping["{location_1}"]).toBe("Kyiv");
    expect(mapping["{start_date_1}"]).toBe("2020");
    expect(mapping["{end_date_1}"]).toBe("2024");
  });

  it("uses a custom section name in its private field placeholders", () => {
    const profile = createDefaultProfile();
    profile.personalInfo.fullName = createField("Alice", false);

    const section = createSection("custom", "Volunteering & Service");
    const entry = createDefaultEntry();
    entry.location = createField("Kyiv", true);
    entry.startDate = createField("2020", true);
    entry.organization = createField("Community Center", true);
    section.entries = [entry];
    profile.sections = [section];

    const { redactedProfile } = redactProfile(profile);
    const redactedEntry = redactedProfile.sections[0].entries[0];

    expect(redactedEntry.location?.value).toBe("{volunteering_service_location_1}");
    expect(redactedEntry.startDate?.value).toBe("{volunteering_service_start_date_1}");
    expect(redactedEntry.organization?.value).toBe("{volunteering_service_company_1}");
  });

  it("restores real values from placeholders accurately", () => {
    const mapping = {
      "{full_name}": "John Doe",
      "{company_1}": "Amazon",
    };

    const textWithPlaceholders = "Hello {full_name}, your experience at {company_1} is impressive.";
    const restored = restorePlaceholders(textWithPlaceholders, mapping);

    expect(restored).toBe("Hello John Doe, your experience at Amazon is impressive.");
  });

  it("leaves unknown placeholders untouched when restoring", () => {
    const mapping = {
      "{company_1}": "Amazon",
    };

    const text = "{company_1} and {unknown_placeholder}";
    const restored = restorePlaceholders(text, mapping);

    expect(restored).toBe("Amazon and {unknown_placeholder}");
  });

  it("redacts marked fields without changing matching text in unmarked fields", () => {
    const profile = createDefaultProfile();
    profile.personalInfo.fullName = createField("Secret Agent", true);
    profile.personalInfo.email = createField("agent007@mi6.gov.uk", true);
    profile.personalInfo.phone = createField("+4412345678", true);

    const work = createSection("work_experience");
    const e = createDefaultEntry();
    e.organization = createField("MI6 Secret Service", true);
    e.description = createField("Operated at MI6 Secret Service for 5 years.", false);
    work.entries = [e];
    profile.sections = [work];

    const { redactedProfile, textSummary } = redactProfile(profile);

    expect(redactedProfile.personalInfo.fullName.value).toBe("{full_name}");
    expect(redactedProfile.personalInfo.email.value).toBe("{email}");
    expect(redactedProfile.personalInfo.phone.value).toBe("{phone_number}");
    expect(redactedProfile.sections[0].entries[0].organization?.value).toBe("{company_1}");
    expect(redactedProfile.sections[0].entries[0].description?.value).toBe(
      "Operated at MI6 Secret Service for 5 years."
    );
    expect(textSummary).toContain("Operated at MI6 Secret Service for 5 years.");
  });
});
