"use client";

import React, { useState } from "react";
import { ClipboardList, Lock } from "lucide-react";
import type { Quiz } from "@/lib/quiz/schema";
import type { ChatError } from "@/lib/types";
import { ConfirmDialog } from "../ConfirmDialog";
import { UntrustedBadge } from "../context/UntrustedBadge";
import { QuestionField } from "./QuestionField";
import { QuizResultsCard } from "./QuizResultsCard";

export interface QuizCardProps {
  quiz: Quiz;
  evaluating?: boolean;
  evalError?: ChatError | null;
  /** Submit / retry / new-quiz are disabled (no key, or the chat is busy). */
  actionsDisabled?: boolean;
  onAnswer: (questionId: string, value: string) => void;
  onStart: () => void;
  onDismiss: () => void;
  onReopen: () => void;
  onSubmit: () => void;
  onRetry: () => void;
  onNewQuiz: (weakTopics: string[]) => void;
}

/**
 * Presentational quiz card. Never renders the rubric: grading notes stay hidden
 * until the evaluation (which shows model answers, not the rubric).
 */
export function QuizCard({
  quiz,
  evaluating,
  evalError,
  actionsDisabled,
  onAnswer,
  onStart,
  onDismiss,
  onReopen,
  onSubmit,
  onRetry,
  onNewQuiz,
}: QuizCardProps) {
  const [confirming, setConfirming] = useState(false);
  const total = quiz.questions.length;
  const answered = quiz.questions.filter((q) => (quiz.answers[q.id] ?? "").trim()).length;
  const skipped = total - answered;
  const locked = quiz.status === "submitted" || quiz.status === "evaluated" || quiz.status === "failed";
  const choiceCount = quiz.questions.filter((q) => q.type === "single_choice").length;

  if (quiz.status === "dismissed") {
    return (
      <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-xs text-slate-500">
        <span>Quiz “{quiz.title}” dismissed.</span>
        <button type="button" onClick={onReopen} className="font-medium text-blue-700 dark:text-blue-300 hover:underline">
          Show again
        </button>
      </div>
    );
  }

  return (
    <section
      aria-label={`Quiz: ${quiz.title}`}
      className="rounded-xl border border-indigo-200 dark:border-indigo-900 bg-white dark:bg-slate-900 p-3 sm:p-4 space-y-4 text-left"
    >
      <header className="space-y-1.5">
        <div className="flex items-start gap-2">
          <ClipboardList className="w-4 h-4 mt-0.5 text-indigo-600 dark:text-indigo-400 flex-shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{quiz.title}</h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {quiz.role} · {total} questions ({total - choiceCount} open, {choiceCount} choice)
            </p>
          </div>
        </div>
        {quiz.sources.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <span>Based on:</span>
            {quiz.sources.map((s) => (
              <span key={s.id} className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                {s.title}
              </span>
            ))}
            <UntrustedBadge />
          </div>
        )}
      </header>

      {quiz.status === "offered" ? (
        <div className="space-y-2">
          <p className="text-sm text-slate-700 dark:text-slate-300">The assistant suggests a short quiz to practise for this position.</p>
          <div className="flex gap-2">
            <button type="button" onClick={onStart} className="px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg">
              Start
            </button>
            <button type="button" onClick={onDismiss} className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded-lg">
              Not now
            </button>
          </div>
        </div>
      ) : (
        <>
          {quiz.status !== "evaluated" && (
            <div className="space-y-4">
              {quiz.questions.map((q, i) => (
                <QuestionField
                  key={q.id}
                  question={q}
                  number={i + 1}
                  value={quiz.answers[q.id] ?? ""}
                  disabled={locked}
                  onChange={(v) => onAnswer(q.id, v)}
                />
              ))}
            </div>
          )}

          {!locked && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
              <span className="text-[11px] text-slate-500 tabular-nums" aria-live="polite">
                {answered} of {total} answered · saved in this browser
              </span>
              <div className="flex gap-2">
                <button type="button" onClick={onDismiss} className="px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg">
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => setConfirming(true)}
                  disabled={answered === 0 || actionsDisabled}
                  className="px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-40 rounded-lg"
                >
                  Submit answers
                </button>
              </div>
            </div>
          )}

          {locked && quiz.status !== "evaluated" && !evaluating && !evalError && quiz.status === "submitted" && (
            <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <Lock className="w-3 h-3" aria-hidden="true" /> Answers submitted.
            </p>
          )}

          {(locked || evaluating) && (
            <QuizResultsCard
              quiz={quiz}
              result={quiz.result}
              evaluating={evaluating}
              error={evalError ?? (quiz.status === "failed" ? { kind: "general_error", message: quiz.error ?? "Evaluation failed." } : null)}
              onRetry={onRetry}
              onNewQuiz={onNewQuiz}
              actionsDisabled={actionsDisabled}
            />
          )}
        </>
      )}

      <ConfirmDialog
        isOpen={confirming}
        title="Submit answers?"
        message={
          skipped > 0
            ? `You answered ${answered} of ${total} questions. ${skipped} will be sent as skipped. Answers are locked after submitting and sent to the model provider for evaluation.`
            : `All ${total} questions are answered. Answers are locked after submitting and sent to the model provider for evaluation.`
        }
        confirmLabel="Submit"
        isDestructive={false}
        onConfirm={() => {
          setConfirming(false);
          onSubmit();
        }}
        onCancel={() => setConfirming(false)}
      />
    </section>
  );
}
