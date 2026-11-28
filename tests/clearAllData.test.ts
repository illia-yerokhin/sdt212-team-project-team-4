import { afterEach, describe, expect, it } from "vitest";
import { clearAllLocalData } from "../src/lib/clearAllData";
import { CONTEXT_STORAGE_KEY } from "../src/lib/context/sourceStore";
import { QUIZ_STORAGE_KEY } from "../src/lib/quiz/quizStore";
import { VACANCY_STORAGE_KEY } from "../src/lib/jobs/store";
import { CV_STORAGE_KEY } from "../src/lib/cv/profileStore";
import { installWindowStorage } from "./helpers/memoryStorage";

const CONVERSATIONS_KEY = "job_search_assistant_conversations_v1";
const LEGACY_VACANCY_KEY = "job_search_assistant_workua_v1";

describe("clear all local data", () => {
  afterEach(() => {
    delete (globalThis as any).window;
  });

  it("removes conversations, Context materials, quizzes and saved vacancies, and keeps the CV profile", () => {
    const storage = installWindowStorage();
    (globalThis as any).window.dispatchEvent = () => true;
    for (const key of [CONVERSATIONS_KEY, CONTEXT_STORAGE_KEY, QUIZ_STORAGE_KEY, VACANCY_STORAGE_KEY, LEGACY_VACANCY_KEY, CV_STORAGE_KEY]) {
      storage.setItem(key, "[]");
    }

    clearAllLocalData();

    expect(storage.getItem(CONVERSATIONS_KEY)).toBeNull();
    expect(storage.getItem(CONTEXT_STORAGE_KEY)).toBeNull();
    expect(storage.getItem(QUIZ_STORAGE_KEY)).toBeNull();
    expect(storage.getItem(VACANCY_STORAGE_KEY)).toBeNull();
    expect(storage.getItem(LEGACY_VACANCY_KEY)).toBeNull();
    expect(storage.getItem(CV_STORAGE_KEY)).toBe("[]");
  });

  it("keeps clearing the other stores when one of them fails", () => {
    const cleared: string[] = [];
    clearAllLocalData({
      conversations: { clearAll: () => { cleared.push("conversations"); } },
      sources: { clearAll: () => { throw new Error("storage unavailable"); } },
      quizzes: { clearAll: () => { cleared.push("quizzes"); } },
      vacancies: { clear: () => { cleared.push("vacancies"); } },
    });
    expect(cleared).toEqual(["conversations", "quizzes", "vacancies"]);
  });
});
