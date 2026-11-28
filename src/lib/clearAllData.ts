import { conversationStorage } from "./storage";
import { sourceStore } from "./context/sourceStore";
import { quizStore } from "./quiz/quizStore";
import { vacancyStore } from "./jobs/store";

export interface LocalDataStores {
  conversations: { clearAll(): void | Promise<void> };
  sources: { clearAll(): void };
  quizzes: { clearAll(): void };
  vacancies: { clear(): void };
}

const defaultStores: LocalDataStores = {
  conversations: conversationStorage,
  sources: sourceStore,
  quizzes: quizStore,
  vacancies: vacancyStore,
};

/**
 * "Clear all conversations": removes everything the chat keeps in this browser —
 * conversations, Context materials, quizzes and saved vacancies. The CV profile is
 * kept; it has its own "Delete profile" button on /cv. Each store is cleared even if
 * another one fails, so one unavailable store cannot leave the rest behind.
 */
export function clearAllLocalData(stores: LocalDataStores = defaultStores): void {
  const steps = [
    () => stores.conversations.clearAll(),
    () => stores.sources.clearAll(),
    () => stores.quizzes.clearAll(),
    () => stores.vacancies.clear(),
  ];
  for (const step of steps) {
    try {
      void step();
    } catch {
      // Keep clearing the other stores.
    }
  }
}
