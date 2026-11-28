"use client";

import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Message } from "@/lib/types";
import { ToolCard } from "./toolCards";
import { TypingDots } from "./TypingDots";
import { ProcessLog } from "./ProcessLog";
import { isPinnedToolCall } from "@/lib/agentProcess";
import { normalizeVacancyUrl } from "@/lib/jobs/schema";
import { SKILL_LABELS } from "@/lib/skills/catalog";
import { linkEvidenceRefs, refsFromEvidenceHref } from "@/lib/skills/evidence";
import { EvidenceChip } from "./EvidenceChip";

interface MessageBubbleProps {
  message: Message;
  onApproveTool?: (toolCallId: string) => void;
  onDenyTool?: (toolCallId: string) => void;
  /** This assistant message is the reply currently being generated. */
  isStreaming?: boolean;
}

export function MessageBubble({ message, onApproveTool, onDenyTool, isStreaming }: MessageBubbleProps) {
  const isUser = message.role === "user";
  // Quiz forms need the full width of the chat column.
  const hasQuiz = message.toolCalls?.some((tc) => tc.toolName === "create_quiz") ?? false;
  // While waiting for the user's approval the turn is theirs, so no "working" dots.
  const awaitingUser = message.toolCalls?.some((tc) => tc.status === "pending_approval") ?? false;
  const showDots = !isUser && !!isStreaming && !awaitingUser;
  const hasBody = !!message.content || (message.toolCalls?.length ?? 0) > 0 || (message.processNotes?.length ?? 0) > 0;
  // Work steps go into the collapsed log; the quiz form and write actions stay visible.
  const indexed = (message.toolCalls ?? []).map((toolCall, index) => ({ index, toolCall }));
  const processSteps = indexed.filter(({ toolCall }) => !isPinnedToolCall(toolCall));
  const pinned = indexed.filter(({ toolCall }) => isPinnedToolCall(toolCall));

  return (
    <div
      className={`flex flex-col w-full my-3 ${
        isUser ? "items-end" : "items-start"
      }`}
    >
      <div className="text-xs text-slate-400 dark:text-slate-500 mb-1 px-1 font-medium">
        {isUser ? "You" : "Career Assistant"}
        {!isUser && message.career && <span className="ml-2 rounded bg-blue-50 px-2 py-0.5 text-[10px] text-blue-700 dark:bg-slate-800 dark:text-blue-300">{SKILL_LABELS[message.career.skillName] ?? "Career skill"}</span>}
      </div>

      <div
        className={`${hasQuiz ? "w-full" : "max-w-[92%] sm:max-w-[85%] lg:max-w-[75%]"} rounded-2xl px-4 py-3 shadow-sm transition-colors ${
          isUser
            ? "bg-blue-600 text-white rounded-tr-sm"
            : "bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-800 rounded-tl-sm"
        }`}
      >
        {isUser ? (
          <div className="whitespace-pre-wrap text-sm leading-relaxed break-words">
            {message.content}
          </div>
        ) : (
          <>
          <ProcessLog
            steps={processSteps}
            notes={message.processNotes ?? []}
            isStreaming={isStreaming}
            onApproveTool={onApproveTool}
            onDenyTool={onDenyTool}
          />
          <div className="prose prose-sm max-w-none text-slate-800 dark:text-slate-100 break-words leading-relaxed">
            {message.content ? (
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  // GFM tables: wide tables scroll inside the bubble instead of stretching the page.
                  table: ({ children }) => (
                    <div className="not-prose my-2 overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
                      <table className="min-w-full border-collapse text-xs">{children}</table>
                    </div>
                  ),
                  thead: ({ children }) => <thead className="bg-slate-100 dark:bg-slate-800">{children}</thead>,
                  tr: ({ children }) => (
                    <tr className="border-b border-slate-200 dark:border-slate-700 last:border-b-0 even:bg-slate-50/60 dark:even:bg-slate-800/40">
                      {children}
                    </tr>
                  ),
                  th: ({ children, style }) => (
                    <th style={style} className="px-3 py-2 text-left font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                      {children}
                    </th>
                  ),
                  td: ({ children, style }) => (
                    <td style={style} className="px-3 py-2 align-top text-slate-700 dark:text-slate-300">
                      {children}
                    </td>
                  ),
                  a: ({ href, children }) => {
                    const evidenceRefs = refsFromEvidenceHref(href);
                    if (evidenceRefs) {
                      return <EvidenceChip refs={evidenceRefs} evidence={message.cvEvidence ?? []} label={children} />;
                    }
                    const sourceUrl = href ? normalizeVacancyUrl(href) : null;
                    const isKnownJob = /^(?:https?:\/\/(?:www\.)?work\.ua)?\/(?:en\/)?jobs\/|^(?:https?:\/\/jobs\.dou\.ua)?\/companies\/[^/]+\/vacancies\//i.test(href ?? "");
                    if (isKnownJob && (!sourceUrl || !message.sources?.some((source) => source.url === sourceUrl))) return <span title="This vacancy was not returned by retrieval">{children} (unverified source)</span>;
                    return (
                    <a
                      href={sourceUrl ?? href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 dark:text-blue-400 underline hover:text-blue-800 dark:hover:text-blue-300"
                    >
                      {children}
                    </a>
                    );
                  },
                  code: ({ children, className }) => {
                    const isInline = !className;
                    return isInline ? (
                      <code className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-1.5 py-0.5 rounded text-xs font-mono">
                        {children}
                      </code>
                    ) : (
                      <pre className="bg-slate-900 dark:bg-slate-950 text-slate-100 p-3 rounded-lg overflow-x-auto text-xs font-mono my-2 border border-slate-800">
                        <code>{children}</code>
                      </pre>
                    );
                  },
                }}
              >
                {message.cvEvidence?.length ? linkEvidenceRefs(message.content, message.cvEvidence) : message.content}
              </ReactMarkdown>
            ) : null}
          </div>
          </>
        )}

        {!isUser && Boolean(message.sources?.length) && (
          <div className="mt-3 space-y-2 border-t border-slate-200 pt-3 dark:border-slate-700">
            <p className="text-xs font-semibold text-slate-500">Retrieved vacancy sources</p>
            {message.sources!.map((source) => (
              <div key={source.sourceId} className="text-xs">
                <a href={source.url} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline dark:text-blue-400">{source.title}</a>
                <p className="mt-0.5 text-slate-500">{source.importedManually ? "Manually imported" : "Downloaded"} {new Date(source.fetchedAt).toLocaleDateString("en-GB")} · Saved snapshot</p>
              </div>
            ))}
          </div>
        )}

        {pinned.length > 0 && (
          <div className={`space-y-2 ${message.content ? "mt-3 border-t border-slate-100 dark:border-slate-800 pt-2" : ""}`}>
            {pinned.map(({ toolCall: tc }) => (
              <ToolCard
                key={tc.toolCallId}
                toolCall={tc}
                onApprove={onApproveTool ? () => onApproveTool(tc.toolCallId) : undefined}
                onDenyTool={onDenyTool ? () => onDenyTool(tc.toolCallId) : undefined}
              />
            ))}
          </div>
        )}

        {showDots && (
          <div className={hasBody ? "mt-2" : undefined}>
            <TypingDots />
          </div>
        )}
      </div>
    </div>
  );
}
