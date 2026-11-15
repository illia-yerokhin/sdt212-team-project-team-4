import { profileStore } from "../cv/profileStore";
import { vacancyStore } from "../jobs/store";
import { CareerSelectionSchema, CareerTaskSchema, type CareerTask } from "./context";
import { prepareProfessionalProfile } from "./profileContext";

export function prepareCareerTask(input: unknown): CareerTask {
  const selection = CareerSelectionSchema.parse(input);
  const vacancy = vacancyStore.list().find((job) => job.id === selection.vacancyId);
  if (!vacancy) throw new Error("Select a saved vacancy for this skill. Search DOU first if your collection is empty.");
  const useCv = selection.skillName === "cv-vacancy-match" || selection.includeCv;
  let profile = null;
  if (useCv) {
    const stored = profileStore.load();
    if (stored.isCorrupted || !stored.profile) throw new Error("Save a CV in the CV builder before using this skill with CV evidence.");
    profile = prepareProfessionalProfile(stored.profile);
  }
  return CareerTaskSchema.parse({ skillName: selection.skillName, sessionId: selection.sessionId, vacancy, profile });
}
