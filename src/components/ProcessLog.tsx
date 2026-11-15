"use client";

import React, { useContext, useId, useState } from "react";
import { AlertCircle, CheckCircle2, ChevronDown, ChevronRight, Loader2 } from "lucide-react";
import type { ProcessNote, ToolCallRecord } from "@/lib/types";
import { stepLabel } from "@/lib/agentProcess";
import { ToolCard } from "./toolCards";
import { ChatScrollContext } from "./chatScroll";

interface ProcessLogProps {
  /** Tool calls that belong in the log, with their index in the message. */
  steps: Array<{ index: number; toolCall: ToolCallRecord }>;
  notes: ProcessNote[];
  isStreaming?: boolean;
  onApproveTool?: (toolCallId: string) => void;
  onDenyTool?: (toolCallId: string) => void;
}

/**
 * The agent's work (tool steps and text between them) as one compact line showing the
 * latest step. Expanding it shows every note and tool card in order.
 */
export function ProcessLog({ steps, notes, isStreaming, onApproveTool, onDenyTool }: ProcessLogProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const { pauseAutoScroll } = useContext(ChatScrollContext);
  if (steps.length === 0 && notes.length === 0) return null;

  const last = steps[steps.length - 1]?.toolCall;
  const running = steps.some(({ toolCall }) => toolCall.status === "executing" || toolCall.status === "approved");
  const failed = !!last && (last.status === "failed" || last.status === "denied");
  const label = last ? stepLabel(last) : isStreaming ? "Working…" : "Notes";
  const count = steps.length;

  const icon = running ? (
    <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-500" aria-hidden="true" />
  ) : failed ? (
    <AlertCircle className="w-3.5 h-3.5 text-rose-500" aria-hidden="true" />
  ) : (
    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
  );

  // Notes are placed before the tool call that followed them; trailing notes go last.
  const maxIndex = steps.length ? steps[steps.length - 1].index : -1;
  const trailing = notes.filter((n) => n.beforeTool > maxIndex);
  const placed = new Set<ProcessNote>();

  return (
    <div className="mb-2 not-prose">
      <button
        type="button"
        onClick={() => {
          // Reading the log: stop following new text until the user scrolls back down.
          if (!open) pauseAutoScroll();
          setOpen((o) => !o);
        }}
        aria-expanded={open}
        aria-controls={panelId}
        className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
      >
        {icon}
        <span className="flex-1 min-w-0 truncate">{label}</span>
        {count > 1 && <span className="shrink-0 text-slate-400 dark:text-slate-500">{count} steps</span>}
        {open ? (
          <ChevronDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        ) : (
          <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        )}
        <span className="sr-only">{open ? "Hide agent steps" : "Show agent steps"}</span>
      </button>

      {open && (
        <div id={panelId} className="mt-2 space-y-2 pl-2 border-l-2 border-slate-200 dark:border-slate-700">
          {steps.map(({ index, toolCall }) => {
            // Notes written before earlier pinned calls (not in this list) also appear here.
            const before = notes.filter((n) => n.beforeTool <= index && !placed.has(n));
            before.forEach((n) => placed.add(n));
            return (
              <React.Fragment key={toolCall.toolCallId}>
                {before.map((n, i) => (
                  <Note key={`${index}-${i}`} text={n.text} />
                ))}
                <ToolCard
                  toolCall={toolCall}
                  onApprove={onApproveTool ? () => onApproveTool(toolCall.toolCallId) : undefined}
                  onDenyTool={onDenyTool ? () => onDenyTool(toolCall.toolCallId) : undefined}
                />
              </React.Fragment>
            );
          })}
          {trailing.filter((n) => !placed.has(n)).map((n, i) => (
            <Note key={`t-${i}`} text={n.text} />
          ))}
        </div>
      )}
    </div>
  );
}

function Note({ text }: { text: string }) {
  return <p className="text-xs text-slate-500 dark:text-slate-400 whitespace-pre-wrap break-words">{text}</p>;
}
