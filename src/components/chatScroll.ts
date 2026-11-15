import { createContext } from "react";

/** Lets message content (e.g. expanding the work log) stop the chat from following new text. */
export const ChatScrollContext = createContext<{ pauseAutoScroll: () => void }>({ pauseAutoScroll: () => {} });
