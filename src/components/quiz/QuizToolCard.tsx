"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import type { ToolCallRecord, ChatError } from "@/lib/types";
import type { Quiz } from "@/lib/quiz/schema";
import { quizStore } from "@/lib/quiz/quizStore";
import { requestEvaluation } from "@/lib/quiz/evaluateClient";
import { answersToUserMessage, resultToMarkdown } from "@/lib/quiz/resultToMarkdown";
import { QuizCard } from "./QuizCard";

export interface QuizActions {
  /** False when there is no key or the chat is streaming. */
  canAct: boolean;
  /** Appends the submitted answers and the results to the conversation history. */
  appendExchange: (conversationId: string, userText: string, assistantText: string) => void;
  /** Sends a normal chat message as the user. */
  sendMessage: (text: string) => void;
}

export const QuizActionsContext = createContext<QuizActions | null>(null);

function useQuiz(id: string): Quiz | null {
  const [quiz, setQuiz] = useState<Quiz | null>(() => quizStore.get(id));
  useEffect(() => {
    const refresh = () => setQuiz(quizStore.get(id));
    refresh();
    return quizStore.subscribe(refresh);
  }, [id]);
  return quiz;
}

/** create_quiz tool call rendered as the interactive quiz. */
export function QuizToolCard({ toolCall }: { toolCall: ToolCallRecord }) {
  const actions = useContext(QuizActionsContext);
  const quiz = useQuiz(toolCall.toolCallId);
  const [evaluating, setEvaluating] = useState(false);
  const [evalError, setEvalError] = useState<ChatError | null>(null);

  const evaluate = useCallback(async () => {
    const current = quizStore.get(toolCall.toolCallId);
    if (!current || !actions) return;
    quizStore.setStatus(current.id, "submitted");
    setEvalError(null);
    setEvaluating(true);
    try {
      const submitted = quizStore.get(current.id) ?? current;
      const res = await requestEvaluation(submitted);
      if (res.ok) {
        const saved = quizStore.saveResult(current.id, res.result);
        if (saved) actions.appendExchange(saved.conversationId, answersToUserMessage(saved), resultToMarkdown(saved, res.result));
      } else {
        quizStore.setStatus(current.id, "failed", res.error.message);
        setEvalError(res.error);
      }
    } finally {
      setEvaluating(false);
    }
  }, [actions, toolCall.toolCallId]);

  const shell = "p-3 rounded-xl border text-xs";

  if (toolCall.status === "executing") {
    return (
      <div className={`${shell} flex items-center gap-2 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300`}>
        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /> Preparing quiz…
      </div>
    );
  }
  if (toolCall.status === "failed" || (toolCall.result && toolCall.result.error)) {
    return (
      <div className={`${shell} border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300`}>
        The assistant tried to create a quiz, but it was invalid: {toolCall.error ?? toolCall.result?.error}
      </div>
    );
  }
  if (!quiz) {
    return (
      <div className={`${shell} border-dashed border-slate-300 dark:border-slate-700 text-slate-500`}>
        This quiz is no longer available in this browser.
      </div>
    );
  }

  // Submitted but not evaluating here: the page was reloaded mid-evaluation.
  const interrupted =
    quiz.status === "submitted" && !evaluating && !evalError
      ? { kind: "general_error" as const, message: "The evaluation was interrupted." }
      : null;

  return (
    <QuizCard
      quiz={quiz}
      evaluating={evaluating}
      evalError={evalError ?? interrupted}
      actionsDisabled={!actions?.canAct || evaluating}
      onAnswer={(qid, v) => quizStore.setAnswer(quiz.id, qid, v)}
      onStart={() => quizStore.setStatus(quiz.id, "open")}
      onDismiss={() => quizStore.setStatus(quiz.id, "dismissed")}
      onReopen={() => quizStore.setStatus(quiz.id, "open")}
      onSubmit={evaluate}
      onRetry={evaluate}
      onNewQuiz={(topics) =>
        actions?.sendMessage(
          `Create a new quiz for the ${quiz.role} position focused on these topics I struggled with: ${topics.join(", ")}.`
        )
      }
    />
  );
}
