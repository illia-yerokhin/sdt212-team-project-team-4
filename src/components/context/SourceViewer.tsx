"use client";

import React from "react";
import { ArrowLeft, Paperclip, Trash2 } from "lucide-react";
import { ContextSource, describeOrigin, SOURCE_KIND_LABELS } from "@/lib/context/schema";
import { UntrustedBadge } from "./UntrustedBadge";

interface SourceViewerProps {
  source: ContextSource;
  attached: boolean;
  onBack: () => void;
  onToggleAttach: () => void;
  onDelete?: () => void;
}

/** Shows a source as plain text only: never HTML, never rendered Markdown. */
export function SourceViewer({ source, attached, onBack, onToggleAttach, onDelete }: SourceViewerProps) {
  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex items-center gap-2 pb-3">
        <button
          type="button"
          onClick={onBack}
          className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Back to the library"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">{source.title}</h3>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <span>{SOURCE_KIND_LABELS[source.kind]}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate max-w-[10rem]">{describeOrigin(source.origin)}</span>
            <span aria-hidden="true">·</span>
            <span>{source.text.length.toLocaleString()} chars</span>
            <UntrustedBadge />
          </div>
        </div>
      </div>

      <pre
        className="flex-1 min-h-0 overflow-auto whitespace-pre-wrap break-words text-xs leading-relaxed font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-slate-800 dark:text-slate-200"
        tabIndex={0}
        aria-label={`Text of ${source.title}`}
      >
        {source.text}
      </pre>

      <div className="flex items-center justify-between gap-2 pt-3">
        {onDelete ? (
          <button
            type="button"
            onClick={onDelete}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" /> Delete
          </button>
        ) : (
          <span />
        )}
        <button
          type="button"
          onClick={onToggleAttach}
          aria-pressed={attached}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg ${
            attached
              ? "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700"
              : "bg-blue-600 hover:bg-blue-700 text-white"
          }`}
        >
          <Paperclip className="w-3.5 h-3.5" aria-hidden="true" />
          {attached ? "Detach from conversation" : "Attach to conversation"}
        </button>
      </div>
    </div>
  );
}
