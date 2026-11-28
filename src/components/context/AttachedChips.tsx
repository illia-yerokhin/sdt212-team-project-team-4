"use client";

import React from "react";
import { Library, X } from "lucide-react";
import { CONTEXT_WARN_RATIO, MAX_CONTEXT_CHARS, SOURCE_KIND_LABELS, SourceKind } from "@/lib/context/schema";

export interface AttachedChipItem {
  id: string;
  title: string;
  kind: SourceKind;
  chars: number;
}

interface AttachedChipsProps {
  items: AttachedChipItem[];
  libraryCount: number;
  onDetach: (id: string) => void;
  onOpenPanel: () => void;
  /** Extra controls shown right after the Context button (e.g. the career skill picker). */
  extra?: React.ReactNode;
}

export type BudgetLevel = "ok" | "warn" | "over";

export function budgetLevel(total: number, max = MAX_CONTEXT_CHARS): BudgetLevel {
  if (total > max) return "over";
  if (total >= max * CONTEXT_WARN_RATIO) return "warn";
  return "ok";
}

/** Items that do not fit in the budget, in attachment order. */
export function itemsOverBudget(items: AttachedChipItem[], max = MAX_CONTEXT_CHARS): AttachedChipItem[] {
  let running = 0;
  const over: AttachedChipItem[] = [];
  for (const i of items) {
    running += i.chars;
    if (running > max) over.push(i);
  }
  return over;
}

export function AttachedChips({ items, libraryCount, onDetach, onOpenPanel, extra }: AttachedChipsProps) {
  const total = items.reduce((n, i) => n + i.chars, 0);
  const level = budgetLevel(total);
  const pct = Math.min(100, Math.round((total / MAX_CONTEXT_CHARS) * 100));
  const over = level === "over" ? itemsOverBudget(items) : [];

  const barColor = level === "over" ? "bg-rose-500" : level === "warn" ? "bg-amber-500" : "bg-blue-500";
  const textColor =
    level === "over" ? "text-rose-700 dark:text-rose-300" : level === "warn" ? "text-amber-700 dark:text-amber-300" : "text-slate-500 dark:text-slate-400";

  return (
    <div className="w-full max-w-4xl mx-auto px-4 pt-3 space-y-1.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onOpenPanel}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label={`Open context materials (${libraryCount} in library, ${items.length} attached)`}
        >
          <Library className="w-3.5 h-3.5" aria-hidden="true" />
          Context
          <span className="min-w-[1.25rem] px-1 rounded-full bg-slate-200 dark:bg-slate-700 text-[10px] leading-4 text-center">
            {items.length}
          </span>
        </button>
        {extra}
        {items.map((i) => (
          <span
            key={i.id}
            className="inline-flex items-center gap-1 max-w-[14rem] pl-2 pr-1 py-0.5 text-[11px] rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-200 border border-blue-200 dark:border-blue-900"
            title={`${SOURCE_KIND_LABELS[i.kind]} · ${i.chars.toLocaleString()} chars · untrusted`}
          >
            <span className="truncate">{i.title}</span>
            <button
              type="button"
              onClick={() => onDetach(i.id)}
              className="p-0.5 rounded hover:bg-blue-100 dark:hover:bg-blue-900"
              aria-label={`Detach ${i.title}`}
            >
              <X className="w-3 h-3" aria-hidden="true" />
            </button>
          </span>
        ))}
      </div>

      {items.length > 0 && (
        <div className="flex items-center gap-2">
          <div
            className="flex-1 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden"
            role="meter"
            aria-label="Attached context size"
            aria-valuemin={0}
            aria-valuemax={MAX_CONTEXT_CHARS}
            aria-valuenow={total}
          >
            <div className={`h-full ${barColor}`} style={{ width: `${pct}%` }} />
          </div>
          <span className={`text-[11px] tabular-nums ${textColor}`}>
            {total.toLocaleString()} / {MAX_CONTEXT_CHARS.toLocaleString()}
          </span>
        </div>
      )}
      {level === "warn" && <p className={`text-[11px] ${textColor}`}>Attached materials are close to the size limit.</p>}
      {level === "over" && (
        <p role="alert" className={`text-[11px] ${textColor}`}>
          Too much attached. Detach {over.map((i) => `"${i.title}"`).join(", ")} or another source before sending.
        </p>
      )}
    </div>
  );
}
