"use client";

import React from "react";
import { CheckCircle2, CircleDashed, Loader2, MinusCircle, RotateCcw, Sparkles, XCircle } from "lucide-react";
import type { Quiz, QuizResult, Verdict } from "@/lib/quiz/schema";
import type { ChatError } from "@/lib/types";

const VERDICTS: Record<Verdict, { label: string; icon: React.ReactNode; cls: string }> = {
  good: {
    label: "Good",
    icon: <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />,
    cls: "text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800",
  },
  partial: {
    label: "Partial",
    icon: <MinusCircle className="w-3.5 h-3.5" aria-hidden="true" />,
    cls: "text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800",
  },
  missing: {
    label: "Missing",
    icon: <XCircle className="w-3.5 h-3.5" aria-hidden="true" />,
    cls: "text-rose-800 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800",
  },
  skipped: {
    label: "Skipped",
    icon: <CircleDashed className="w-3.5 h-3.5" aria-hidden="true" />,
    cls: "text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700",
  },
};

interface QuizResultsCardProps {
  quiz: Quiz;
  result?: QuizResult;
  evaluating?: boolean;
  error?: ChatError | null;
  onRetry?: () => void;
  onNewQuiz?: (weakTopics: string[]) => void;
  actionsDisabled?: boolean;
}

export function QuizResultsCard({ quiz, result, evaluating, error, onRetry, onNewQuiz, actionsDisabled }: QuizResultsCardProps) {
  if (evaluating) {
    return (
      <div role="status" className="flex items-center gap-2 p-3 rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/30 text-sm text-blue-800 dark:text-blue-200">
        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
        Evaluating your answers…
      </div>
    );
  }

  if (error) {
    return (
      <div role="alert" className="p-3 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-sm text-rose-800 dark:text-rose-200 space-y-2">
        <div>
          <span className="font-semibold">Evaluation failed.</span> {error.message}
        </div>
        <p className="text-xs">Your answers are saved. No score is shown until the evaluation succeeds.</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            disabled={actionsDisabled}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 rounded-lg"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" /> Retry evaluation
          </button>
        )}
      </div>
    );
  }

  if (!result) return null;

  const scoreCls =
    result.overallScore >= 75 ? "text-emerald-700 dark:text-emerald-300" : result.overallScore >= 45 ? "text-amber-700 dark:text-amber-300" : "text-rose-700 dark:text-rose-300";

  return (
    <div className="space-y-3">
      <div className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
        <div className="text-center flex-shrink-0">
          <div className={`text-2xl font-bold tabular-nums ${scoreCls}`}>{result.overallScore}</div>
          <div className="text-[10px] uppercase tracking-wide text-slate-500">of 100</div>
        </div>
        <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">{result.summary}</p>
      </div>

      <ol className="space-y-2">
        {result.items.map((item, i) => {
          const q = quiz.questions.find((x) => x.id === item.questionId);
          const v = VERDICTS[item.verdict];
          const answer = (quiz.answers[item.questionId] ?? "").trim();
          return (
            <li key={item.questionId} className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <div className="text-sm text-slate-800 dark:text-slate-100">
                  <span className="font-semibold">{i + 1}.</span> <span className="whitespace-pre-wrap">{q?.prompt}</span>
                </div>
                <span className={`flex-shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[11px] font-semibold ${v.cls}`}>
                  {v.icon}
                  {v.label} · {item.score}/10
                </span>
              </div>
              <div className="text-xs">
                <span className="text-slate-500">Your answer: </span>
                <span className="text-slate-700 dark:text-slate-300 whitespace-pre-wrap">{answer || "(skipped)"}</span>
              </div>
              {item.feedback && (
                <div className="text-xs">
                  <span className="text-slate-500">Feedback: </span>
                  <span className="text-slate-700 dark:text-slate-300 whitespace-pre-wrap">{item.feedback}</span>
                </div>
              )}
              {item.modelAnswer && (
                <details className="text-xs">
                  <summary className="cursor-pointer text-blue-700 dark:text-blue-300 select-none">Model answer</summary>
                  <p className="mt-1 text-slate-700 dark:text-slate-300 whitespace-pre-wrap">{item.modelAnswer}</p>
                </details>
              )}
            </li>
          );
        })}
      </ol>

      {result.weakTopics.length > 0 && (
        <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
          <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">Topics to work on</div>
          <ul className="flex flex-wrap gap-1.5">
            {result.weakTopics.map((t) => (
              <li key={t} className="px-2 py-0.5 rounded-md text-[11px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                {t}
              </li>
            ))}
          </ul>
          {onNewQuiz && (
            <button
              type="button"
              onClick={() => onNewQuiz(result.weakTopics)}
              disabled={actionsDisabled}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" /> New quiz on weak topics
            </button>
          )}
        </div>
      )}
    </div>
  );
}
