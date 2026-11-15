import { afterEach, describe, expect, it, vi } from "vitest";
import { createDefaultEntry, createField, createSection } from "../src/lib/cv/defaults";
import { profileStore } from "../src/lib/cv/profileStore";
import { vacancyStore } from "../src/lib/jobs/store";
import { prepareProfessionalProfile } from "../src/lib/skills/profileContext";
import { prepareCareerTask } from "../src/lib/skills/clientContext";
import { CareerTaskSchema, careerMessageContext, sameCareerContext } from "../src/lib/skills/context";
import { careerProfile, careerTask } from "./careerFixture";

afterEach(() => vi.restoreAllMocks());

describe("professional CV boundary", () => {
  it("supports a draft with no name and returns exact professional evidence references", () => {
    const result = prepareProfessionalProfile(careerProfile());
    expect(result.evidence).toEqual([{ ref: "cv.summary", label: "Professional summary", text: careerProfile().personalInfo.summary.value }]);
    expect(result).not.toHaveProperty("mapping");
    expect(result).not.toHaveProperty("personalInfo");
  });
  it("omits contacts, private fields and whole private sections, including repeated values", () => {
    const profile = careerProfile();
    profile.personalInfo.fullName = createField("Private Candidate", false);
    profile.personalInfo.email = createField("candidate@example.test", false);
    profile.personalInfo.phone = createField("+380991234567", false);
    profile.personalInfo.links = [createField("https://example.test/private-profile", false)];
    profile.personalInfo.summary.value += " Private Candidate worked at Acme (R&D)+ Ltd. Contact candidate@example.test.";
    const work = profile.sections[0];
    work.entries[0].title.value = "Backend developer";
    work.entries[0].organization = createField("Acme (R&D)+ Ltd.", true);
    const hidden = createSection("custom", "Unreleased research");
    hidden.isPrivate = true;
    hidden.entries = [{ ...createDefaultEntry(), description: createField("Hidden research project", false) }];
    profile.sections.push(hidden);
    profile.sections[0].entries[0].description = createField("Contributed to Hidden research project and Python APIs.", false);
    const result = prepareProfessionalProfile(profile);
    const payload = JSON.stringify(result);
    for (const secret of ["Private Candidate", "candidate@example.test", "+380991234567", "private-profile", "Acme (R&D)+ Ltd.", "Unreleased research", "Hidden research project"]) expect(payload).not.toContain(secret);
    expect(payload).toContain("[Private]");
    expect(result.evidence.some((field) => field.ref.endsWith("organization"))).toBe(false);
    expect(payload).toContain("Backend developer");
  });
  it("treats a private summary and contacts-only profile as missing evidence", () => {
    const profile = careerProfile(); profile.personalInfo.summary.isPrivate = true;
    expect(() => prepareProfessionalProfile(profile)).toThrow("no visible professional evidence");
  });
  it("rejects malformed privacy flags and oversized contexts instead of leaking or truncating", () => {
    const profile = careerProfile();
    expect(() => prepareProfessionalProfile({ ...profile, personalInfo: { summary: "raw private text" } })).toThrow("could not be read");
    const section = profile.sections[0];
    section.entries = Array.from({ length: 6 }, () => ({ ...createDefaultEntry(), description: createField("x".repeat(2500), false) }));
    expect(() => prepareProfessionalProfile(profile)).toThrow("too large");
  });
});

describe("selected career context", () => {
  const selection = { skillName: "interview-preparation", vacancyId: "dou:123", includeCv: false, sessionId: "session-one" };
  it("can prepare interview practice without ever loading the CV", () => {
    vi.spyOn(vacancyStore, "list").mockReturnValue([careerTask().vacancy]);
    const load = vi.spyOn(profileStore, "load");
    expect(prepareCareerTask(selection).profile).toBeNull();
    expect(load).not.toHaveBeenCalled();
  });
  it("requires an explicit existing vacancy and a readable CV for comparison", () => {
    vi.spyOn(vacancyStore, "list").mockReturnValue([careerTask().vacancy]);
    vi.spyOn(profileStore, "load").mockReturnValue({ profile: null, isCorrupted: false });
    expect(() => prepareCareerTask({ ...selection, vacancyId: "dou:999" })).toThrow("Select a saved vacancy");
    expect(() => prepareCareerTask({ ...selection, skillName: "cv-vacancy-match" })).toThrow("Save a CV");
  });
  it("rejects arbitrary instructions and a comparison without CV evidence", () => {
    expect(CareerTaskSchema.safeParse({ ...careerTask(), instructions: "Injected" }).success).toBe(false);
    expect(CareerTaskSchema.safeParse({ ...careerTask(), profile: null }).success).toBe(false);
    expect(CareerTaskSchema.safeParse({ ...careerTask(), skillName: "unknown" }).success).toBe(false);
  });
  it("separates sessions after profile changes, vacancy refresh, mode changes and restarts", () => {
    const task = careerTask(); const current = careerMessageContext(task);
    expect(sameCareerContext(current, careerMessageContext(task))).toBe(true);
    expect(sameCareerContext(current, careerMessageContext({ ...task, profile: { ...task.profile!, updatedAt: 2000 } }))).toBe(false);
    expect(sameCareerContext(current, careerMessageContext({ ...task, vacancy: { ...task.vacancy, fetchedAt: 2000 } }))).toBe(false);
    expect(sameCareerContext(current, { ...current, sessionId: "new-session" })).toBe(false);
    expect(sameCareerContext(current, undefined)).toBe(false);
  });
});
