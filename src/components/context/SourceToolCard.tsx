"use client";

import React from "react";
import { BookOpen, Library } from "lucide-react";
import { ToolCallRecord } from "@/lib/types";
import { SOURCE_KIND_LABELS, SourceKind } from "@/lib/context/schema";
import { UntrustedBadge } from "./UntrustedBadge";

const PREVIEW_CHARS = 400;

/** Card for list_context_sources / get_context_source / fetch_job_posting calls. */
export function SourceToolCard({ toolCall }: { toolCall: ToolCallRecord }) {
  const { toolName, status, result, error, args } = toolCall;
  const busy = status === "executing" || status === "pending_approval" || status === "approved";
  const failed = status === "failed" || status === "denied" || (result && typeof result === "object" && "error" in result && !("trust" in result));
  const errorText = error || (result && typeof result === "object" ? (result as any).error : undefined);

  const wrapper =
    "bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-xs text-slate-700 dark:text-slate-300 space-y-2";

  if (toolName === "list_context_sources") {
    const sources: Array<{ id: string; title: string; kind: string; attached: boolean }> = result?.sources ?? [];
    return (
      <div className={wrapper}>
        <div className="flex items-center gap-1.5 font-medium">
          <Library className="w-3.5 h-3.5 text-indigo-500" aria-hidden="true" />
          {busy ? "Looking at your materials…" : failed ? "Could not list materials" : `Looked at your materials (${sources.length})`}
        </div>
        {failed && errorText && <div className="text-rose-600 dark:text-rose-400">{String(errorText)}</div>}
        {!busy && !failed && sources.length > 0 && (
          <ul className="list-disc pl-5 space-y-0.5">
            {sources.map((s) => (
              <li key={s.id}>
                <span className="text-slate-800 dark:text-slate-200">{s.title}</span>{" "}
                <span className="text-slate-500">({s.kind}{s.attached ? ", attached" : ""})</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  // get_context_source and fetch_job_posting share the untrusted envelope.
  const env = result && typeof result === "object" && (result as any).trust === "untrusted" ? (result as any) : null;
  const title: string = env?.source?.title ?? args?.id ?? args?.url ?? "material";
  const kind = env?.source?.kind as SourceKind | undefined;
  const content: string = env?.content ?? "";
  const preview = content.length > PREVIEW_CHARS ? `${content.slice(0, PREVIEW_CHARS)}…` : content;

  return (
    <div className={wrapper}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5 font-medium min-w-0">
          <BookOpen className="w-3.5 h-3.5 text-indigo-500 flex-shrink-0" aria-hidden="true" />
          <span className="truncate">
            {busy ? "Reading" : failed ? "Could not read" : "Read"} <span className="text-slate-900 dark:text-slate-100">{title}</span>
          </span>
        </div>
        <UntrustedBadge />
      </div>
      {kind && (
        <div className="text-[11px] text-slate-500 dark:text-slate-400">
          {SOURCE_KIND_LABELS[kind] ?? kind} · {content.length.toLocaleString()} chars{env?.truncated ? " · truncated" : ""}
        </div>
      )}
      {failed && <div className="text-rose-600 dark:text-rose-400">{status === "denied" ? "Denied by you." : String(errorText ?? "Failed")}</div>}
      {env && content && (
        <details>
          <summary className="cursor-pointer text-[11px] text-blue-700 dark:text-blue-300 select-none">Show preview</summary>
          <pre className="mt-1 max-h-48 overflow-auto whitespace-pre-wrap break-words text-[11px] font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-2">
            {preview}
          </pre>
        </details>
      )}
    </div>
  );
}
