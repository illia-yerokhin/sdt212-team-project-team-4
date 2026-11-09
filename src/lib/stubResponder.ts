import { Responder, ResponderEvent, ResponderParams } from "./responder";

export const stubResponder: Responder = async function* ({
  history,
  signal,
}: ResponderParams): AsyncIterable<ResponderEvent> {
  const lastUserMessage = [...history].reverse().find((m) => m.role === "user");

  if (lastUserMessage && lastUserMessage.content.includes("/fail")) {
    throw new Error("Demo responder simulated failure requested by /fail.");
  }

  const historyCount = history.length;
  const replyParts = [
    "Demo reply, no AI connected yet.",
    ` I received ${historyCount} history message${historyCount === 1 ? "" : "s"}.`,
    " This shows that the chat interface and streaming work properly.",
    " Connect an OpenRouter key in Settings to speak with the real career assistant.",
  ];

  for (const part of replyParts) {
    if (signal?.aborted) {
      break;
    }
    // Small delay to simulate realistic streaming
    await new Promise((r) => setTimeout(r, 40));
    if (signal?.aborted) {
      break;
    }
    yield {
      type: "text",
      text: part,
    };
  }
};
