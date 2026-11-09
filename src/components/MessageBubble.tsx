"use client";

import React from "react";
import ReactMarkdown from "react-markdown";
import { Message } from "@/lib/types";
import { ToolCallCard } from "./ToolCallCard";

interface MessageBubbleProps {
  message: Message;
  onApproveTool?: (toolCallId: string) => void;
  onDenyTool?: (toolCallId: string) => void;
}

export function MessageBubble({ message, onApproveTool, onDenyTool }: MessageBubbleProps) {
  const isUser = message.role === "user";

  return (
    <div
      className={`flex flex-col w-full my-3 ${
        isUser ? "items-end" : "items-start"
      }`}
    >
      <div className="text-xs text-slate-400 dark:text-slate-500 mb-1 px-1 font-medium">
        {isUser ? "You" : "Career Assistant"}
      </div>

      <div
        className={`max-w-[85%] md:max-w-[75%] rounded-2xl px-4 py-3 shadow-sm transition-colors ${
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
          <div className="prose prose-sm max-w-none text-slate-800 dark:text-slate-100 break-words leading-relaxed">
            {message.content ? (
              <ReactMarkdown
                components={{
                  a: ({ href, children }) => (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 dark:text-blue-400 underline hover:text-blue-800 dark:hover:text-blue-300"
                    >
                      {children}
                    </a>
                  ),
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
                {message.content}
              </ReactMarkdown>
            ) : null}
          </div>
        )}

        {/* Display attached tool calls if any */}
        {message.toolCalls && message.toolCalls.length > 0 && (
          <div className="mt-3 space-y-2 border-t border-slate-100 dark:border-slate-800 pt-2">
            {message.toolCalls.map((tc) => (
              <ToolCallCard
                key={tc.toolCallId}
                toolCall={tc}
                onApprove={onApproveTool ? () => onApproveTool(tc.toolCallId) : undefined}
                onDeny={onDenyTool ? () => onDenyTool(tc.toolCallId) : undefined}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
