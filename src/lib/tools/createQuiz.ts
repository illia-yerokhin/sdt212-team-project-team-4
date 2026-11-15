import { ToolDefinition, ToolContext } from "./registry";
import { CreateQuizArgs, CreateQuizArgsSchema, MAX_QUIZ_QUESTIONS, Quiz } from "../quiz/schema";
import { quizStore } from "../quiz/quizStore";
import { getReadableSource } from "../context/resolve";

export interface CreateQuizResult {
  quizId: string;
  questionCount: number;
  status: "shown_to_user" | "offered_to_user";
  instruction: string;
}

/** Did the user ask for a quiz in their latest message? (EN/UK/RU keywords.) */
export function userAskedForQuiz(text: string | undefined): boolean {
  if (!text) return false;
  return /\b(quiz|test me|mock test|questions? for me)\b|квіз|вікторин|тест|протестуй|перевір мене|опитуван|викторин|проверь меня/i.test(text);
}

export const createQuizTool: ToolDefinition<CreateQuizArgs, CreateQuizResult> = {
  name: "create_quiz",
  description:
    `Show the user a quiz form in the chat that checks whether they are ready for a job position. Questions test the knowledge and skills the job needs (concepts, practical tasks, work scenarios, debugging, design decisions), never what the posting says: turn each requirement into a skill check (e.g. "PostgreSQL" -> ask how to speed up a slow query), and skip requirements that cannot be tested by a question (degree, years of experience, location). ${3}-${MAX_QUIZ_QUESTIONS} questions, mostly "open" (free-text); use "single_choice" (2-5 options) only when the answer space is genuinely closed, at most 30% of questions. Every question needs a rubric: the key points a good answer covers (hidden from the user until grading). Put ids of the materials you used (from list_context_sources) in sourceIds. The user answers later and the app grades the answers; do not answer or grade the questions yourself.`,
  parameters: CreateQuizArgsSchema,
  jsonSchema: {
    type: "object",
    properties: {
      title: { type: "string", description: "Short quiz title, e.g. 'Backend Developer — core topics'." },
      role: { type: "string", description: "Position the quiz prepares for." },
      questions: {
        type: "array",
        minItems: 3,
        maxItems: MAX_QUIZ_QUESTIONS,
        items: {
          type: "object",
          properties: {
            prompt: { type: "string", description: "The question as the user sees it. A real interview-style question about the work, understandable without the posting." },
            type: { type: "string", enum: ["open", "single_choice"] },
            options: { type: "array", items: { type: "string" }, description: "Only for single_choice: 2-5 options." },
            rubric: { type: "string", description: "Key points a strong candidate's answer covers. Hidden from the user." },
            topic: { type: "string", description: "Short topic label, e.g. 'SQL indexing'." },
          },
          required: ["prompt", "type", "rubric"],
          additionalProperties: false,
        },
      },
      sourceIds: { type: "array", items: { type: "string" }, description: "Ids of materials the quiz is based on." },
    },
    required: ["title", "role", "questions"],
    additionalProperties: false,
  },
  // Shows a form and stores the quiz in this browser only; sends nothing anywhere.
  risk: "read",
  runsOn: "client",
  execute: (args: CreateQuizArgs, context?: ToolContext) => {
    const quizId: string | undefined = context?.toolCallId;
    const conversationId: string | undefined = context?.conversationId;
    if (!quizId || !conversationId) throw new Error("Missing tool call or conversation id in execution context.");

    // Only list sources the agent may read in this conversation (they are summarised for grading);
    // titles come from the store, not from the model.
    const sources = (args.sourceIds ?? [])
      .map((id) => getReadableSource(id, conversationId))
      .filter((s): s is NonNullable<typeof s> => !!s)
      .map((s) => ({ id: s.id, title: s.title }));

    const offered = !userAskedForQuiz(context?.lastUserText);
    const quiz: Quiz = {
      id: quizId,
      conversationId,
      title: args.title,
      role: args.role,
      sources,
      questions: args.questions.map((q, i) => ({ ...q, id: `q${i + 1}` })),
      status: offered ? "offered" : "open",
      answers: {},
      createdAt: Date.now(),
    };
    if (!quizStore.save(quiz)) throw new Error("Could not save the quiz in browser storage.");

    return {
      quizId,
      questionCount: quiz.questions.length,
      status: offered ? "offered_to_user" : "shown_to_user",
      instruction: offered
        ? "The quiz is offered to the user with Start / Not now buttons. Briefly say why it could help. Do not answer or grade it."
        : "The quiz form is shown above your message. Ask the user to fill it in and press Submit. Do not answer the questions, reveal the rubric or grade anything.",
    };
  },
};
