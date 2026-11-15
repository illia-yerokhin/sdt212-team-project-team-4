"use client";

import React, { useId } from "react";
import { MAX_ANSWER_CHARS, QuizQuestion } from "@/lib/quiz/schema";

interface QuestionFieldProps {
  question: QuizQuestion;
  number: number;
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
}

export function QuestionField({ question, number, value, disabled, onChange }: QuestionFieldProps) {
  const uid = useId();
  const labelId = `${uid}-label`;
  const isChoice = question.type === "single_choice";

  return (
    <fieldset className="space-y-1.5" disabled={disabled}>
      <legend id={labelId} className="text-sm text-slate-800 dark:text-slate-100 leading-snug">
        <span className="font-semibold">{number}.</span> <span className="whitespace-pre-wrap">{question.prompt}</span>
        <span className="ml-2 align-middle inline-block px-1.5 py-0.5 rounded text-[10px] font-medium uppercase tracking-wide bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
          {isChoice ? "Choose one" : "Open answer"}
        </span>
        {question.topic && <span className="ml-1 text-[11px] text-slate-400">· {question.topic}</span>}
      </legend>

      {isChoice ? (
        <div role="radiogroup" aria-labelledby={labelId} className="space-y-1">
          {(question.options ?? []).map((opt, i) => {
            const id = `${uid}-opt-${i}`;
            return (
              <label
                key={id}
                htmlFor={id}
                className={`flex items-start gap-2 px-2.5 py-1.5 rounded-lg border text-sm cursor-pointer ${
                  value === opt
                    ? "border-blue-400 bg-blue-50 dark:bg-blue-950/30 dark:border-blue-700"
                    : "border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                } ${disabled ? "cursor-default opacity-80" : ""}`}
              >
                <input
                  id={id}
                  type="radio"
                  name={`${uid}-choice`}
                  value={opt}
                  checked={value === opt}
                  onChange={() => onChange(opt)}
                  className="mt-0.5 accent-blue-600"
                />
                <span className="text-slate-800 dark:text-slate-200">{opt}</span>
              </label>
            );
          })}
        </div>
      ) : (
        <div>
          <textarea
            aria-labelledby={labelId}
            aria-describedby={`${uid}-count`}
            value={value}
            onChange={(e) => onChange(e.target.value.slice(0, MAX_ANSWER_CHARS))}
            maxLength={MAX_ANSWER_CHARS}
            rows={4}
            placeholder={disabled ? "" : "Write your answer in your own words"}
            className="w-full resize-y text-sm px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-50 dark:disabled:bg-slate-900/60"
          />
          <div
            id={`${uid}-count`}
            className={`text-[11px] text-right tabular-nums ${value.length >= MAX_ANSWER_CHARS ? "text-amber-600 font-medium" : "text-slate-400"}`}
          >
            {value.length} / {MAX_ANSWER_CHARS}
          </div>
        </div>
      )}
    </fieldset>
  );
}
