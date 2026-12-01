"use client";

import React from "react";
import { ToolCallRecord, ToolRisk, needsApproval } from "@/lib/types";
import { sourceStore } from "@/lib/context/sourceStore";

interface ToolCallCardProps {
  toolCall: ToolCallRecord;
  onApprove?: () => void;
  onDeny?: () => void;
}

/** Plain-language approval text for write tools that the user should understand at a glance. */
const APPROVAL_COPY: Record<
  string,
  { title: string; body: (args: any) => string; note: string; approveLabel: string; doneText: string }
> = {
  request_cv_access: {
    title: "The assistant asks to read your CV",
    body: (args) => (typeof args?.reason === "string" && args.reason ? `Reason given: “${args.reason}”` : ""),
    note: "Only the private-safe version is shared: names, contacts and other marked details are replaced with placeholders. Sharing stays on until you turn it off in the Context panel.",
    approveLabel: "Share CV",
    doneText: "CV shared with the assistant (private-safe version).",
  },
  request_source_access: {
    title: "The assistant asks to read a saved material",
    body: (args) => {
      const title = typeof args?.id === "string" ? sourceStore.get(args.id)?.title : undefined;
      const what = title ? `Material: “${title}”.` : "";
      const why = typeof args?.reason === "string" && args.reason ? ` Reason given: “${args.reason}”` : "";
      return (what + why).trim();
    },
    note: "Approving attaches this material to the conversation, so it is also sent with your next messages. You can detach it in the Context panel.",
    approveLabel: "Allow",
    doneText: "Material attached and shared with the assistant.",
  },
};

/** Label colour and the default approval hint for each kind of tool. */
const RISK_STYLE: Record<ToolRisk, { badge: string; hint: string; title: string }> = {
  read: {
    badge: "bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border border-blue-300 dark:border-blue-800",
    hint: "",
    title: "Reads data only; runs without approval",
  },
  write: {
    badge: "bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800",
    hint: "Approval required: this tool changes your data.",
    title: "Changes your data; needs your approval",
  },
  privacy: {
    badge: "bg-violet-100 dark:bg-violet-950/60 text-violet-800 dark:text-violet-300 border border-violet-300 dark:border-violet-800",
    hint: "Approval required: this tool shares your private data with the AI model.",
    title: "Shares private data with the AI model; needs your approval",
  },
};

export function ToolCallCard({ toolCall, onApprove, onDeny }: ToolCallCardProps) {
  const isPending = toolCall.status === "pending_approval";
  const isWrite = needsApproval(toolCall.risk);
  const riskStyle = RISK_STYLE[toolCall.risk] ?? RISK_STYLE.write;
  const copy = APPROVAL_COPY[toolCall.toolName];

  return (
    <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-xs text-slate-700 dark:text-slate-300 space-y-2 transition-colors">
      <div className="flex items-center justify-between font-medium">
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
          Tool: <code className="bg-slate-200 dark:bg-slate-700 px-1 py-0.5 rounded text-indigo-700 dark:text-indigo-300 font-mono">{toolCall.toolName}</code>
        </span>
        <span title={riskStyle.title} className={`px-2 py-0.5 rounded text-[11px] font-semibold uppercase ${riskStyle.badge}`}>
          {toolCall.risk}
        </span>
      </div>

      {copy && (
        <div className="space-y-1">
          <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">{copy.title}</div>
          {copy.body(toolCall.args) && <div className="text-slate-600 dark:text-slate-300">{copy.body(toolCall.args)}</div>}
          {isPending && <div className="text-slate-500 dark:text-slate-400">{copy.note}</div>}
        </div>
      )}

      {!copy && (
      <div>
        <div className="text-slate-500 dark:text-slate-400 mb-0.5 font-medium">Arguments:</div>
        <pre className="bg-slate-100 dark:bg-slate-900/80 p-2 rounded-lg text-[11px] font-mono overflow-x-auto text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-800">
          {JSON.stringify(toolCall.args, null, 2)}
        </pre>
      </div>
      )}

      {toolCall.status === "completed" && copy && (
        <div className="text-emerald-700 dark:text-emerald-400 font-medium">{copy.doneText}</div>
      )}

      {toolCall.status === "completed" && !copy && (
        <div>
          <div className="text-emerald-700 dark:text-emerald-400 mb-0.5 font-medium">Result:</div>
          <pre className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-2 rounded-lg text-[11px] font-mono overflow-x-auto text-emerald-900 dark:text-emerald-200">
            {JSON.stringify(toolCall.result, null, 2)}
          </pre>
        </div>
      )}

      {toolCall.status === "denied" && (
        <div className="text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 p-2 rounded-lg font-medium">
          Action denied by user.
        </div>
      )}

      {toolCall.status === "failed" && (
        <div className="text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 p-2 rounded-lg font-medium">
          Failed: {toolCall.error || "Unknown execution error"}
        </div>
      )}

      {isWrite && toolCall.tainted && (isPending || toolCall.status === "approved") && (
        <div
          role="alert"
          className="flex items-start gap-1.5 text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 p-2 rounded-lg font-medium"
        >
          <span aria-hidden="true">⚠</span>
          <span>This request was made after reading untrusted content. Check the arguments: approve only if you asked for this.</span>
        </div>
      )}

      {isPending && isWrite && (
        <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
          <div className="text-amber-700 dark:text-amber-300 font-medium text-[11px]">
            {copy ? "Your approval is needed." : riskStyle.hint}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onDeny}
              className="px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700"
              aria-label={`Deny ${toolCall.toolName}`}
            >
              Deny
            </button>
            <button
              type="button"
              onClick={onApprove}
              className="px-2.5 py-1 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm"
              aria-label={`Approve ${toolCall.toolName}`}
            >
              {copy?.approveLabel ?? "Approve"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
