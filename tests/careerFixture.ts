import { createDefaultProfile } from "../src/lib/cv/defaults";
import { prepareProfessionalProfile } from "../src/lib/skills/profileContext";
import type { CareerTask } from "../src/lib/skills/context";
import { vacancy } from "./jobsFixture";

export function careerProfile() {
  const profile = createDefaultProfile();
  profile.updatedAt = 1000;
  profile.personalInfo.summary.value = "Built Python APIs with FastAPI and PostgreSQL. Wrote unit tests for two projects.";
  return profile;
}

export function careerTask(skillName: CareerTask["skillName"] = "cv-vacancy-match"): CareerTask {
  return { skillName, sessionId: "session-one", vacancy: vacancy({ source: "dou.ua", id: "dou:123", sourceUrl: "https://jobs.dou.ua/companies/example/vacancies/123/" }), profile: skillName === "cv-vacancy-match" ? prepareProfessionalProfile(careerProfile()) : null };
}
