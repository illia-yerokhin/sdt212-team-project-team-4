"use client";

import React, { useState, useRef, useEffect } from "react";
import { Conversation, Message, ChatError, ToolCallRecord } from "@/lib/types";
import { Responder } from "@/lib/responder";
import { trimHistory } from "@/lib/limits";
import { MessageBubble } from "./MessageBubble";
import { Composer } from "./Composer";
import { ErrorBanner } from "./ErrorBanner";
import { mapProviderError } from "@/lib/errors";

interface ChatWindowProps {
  conversation: Conversation | null;
  responder: Responder;
  disabled?: boolean;
  onSaveConversation: (conv: Conversation) => void;
  onRenameConversation: (id: string, newTitle: string) => void;
  onOpenSettings?: () => void;
}

export function ChatWindow({
  conversation,
  responder,
  disabled = false,
  onSaveConversation,
  onRenameConversation,
  onOpenSettings,
}: ChatWindowProps) {
  const [isStreaming, setIsStreaming] = useState(false);
  const [currentError, setCurrentError] = useState<ChatError | null>(null);
  const [lastUserText, setLastUserText] = useState<string>("");
  const abortControllerRef = useRef<AbortController | null>(null);
  const pendingApprovalResolvers = useRef<Map<string, (approved: boolean) => void>>(new Map());
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [conversation?.messages, isStreaming]);

  const handleStop = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setIsStreaming(false);
    }
  };

  const handleApproveTool = (toolCallId: string) => {
    const resolver = pendingApprovalResolvers.current.get(toolCallId);
    if (resolver) {
      resolver(true);
      pendingApprovalResolvers.current.delete(toolCallId);
    }
  };

  const handleDenyTool = (toolCallId: string) => {
    const resolver = pendingApprovalResolvers.current.get(toolCallId);
    if (resolver) {
      resolver(false);
      pendingApprovalResolvers.current.delete(toolCallId);
    }
  };

  const sendMessage = async (text: string) => {
    if (!conversation) return;
    setCurrentError(null);
    setLastUserText(text);

    // 1. Create user message
    const userMessage: Message = {
      id: `msg_u_${Date.now()}`,
      role: "user",
      content: text,
      createdAt: Date.now(),
    };

    const isFirstUserMessage = conversation.messages.length === 0;
    let updatedTitle = conversation.title;
    if (isFirstUserMessage || conversation.title === "New Conversation") {
      updatedTitle = text.slice(0, 32).trim() + (text.length > 32 ? "..." : "");
      onRenameConversation(conversation.id, updatedTitle);
    }

    const messagesWithUser = [...conversation.messages, userMessage];
    const updatedConv: Conversation = {
      ...conversation,
      title: updatedTitle,
      updatedAt: Date.now(),
      messages: messagesWithUser,
    };
    onSaveConversation(updatedConv);

    // 2. Prepare assistant placeholder
    const assistantMessageId = `msg_a_${Date.now()}`;
    let assistantMessage: Message = {
      id: assistantMessageId,
      role: "assistant",
      content: "",
      createdAt: Date.now(),
      toolCalls: [],
    };

    let activeMessages = [...messagesWithUser, assistantMessage];
    onSaveConversation({
      ...updatedConv,
      messages: activeMessages,
    });

    setIsStreaming(true);
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const historyToPass = trimHistory(messagesWithUser);
      const executionContext = {
        conversationId: conversation.id,
        onRenameConversation: (newTitle: string) => {
          onRenameConversation(conversation.id, newTitle);
        },
      };

      for await (const event of responder({
        history: historyToPass,
        signal: controller.signal,
        context: executionContext,
      })) {
        if (controller.signal.aborted) break;

        if (event.type === "text") {
          assistantMessage = {
            ...assistantMessage,
            content: assistantMessage.content + event.text,
          };
          activeMessages = [...messagesWithUser, assistantMessage];
          onSaveConversation({
            ...updatedConv,
            updatedAt: Date.now(),
            messages: activeMessages,
          });
        } else if (event.type === "tool_call") {
          const newToolCall: ToolCallRecord = {
            toolCallId: event.toolCallId,
            toolName: event.toolName,
            args: event.args,
            risk: event.risk,
            status: event.risk === "write" ? "pending_approval" : "executing",
          };
          assistantMessage = {
            ...assistantMessage,
            toolCalls: [...(assistantMessage.toolCalls || []), newToolCall],
          };
          activeMessages = [...messagesWithUser, assistantMessage];
          onSaveConversation({
            ...updatedConv,
            updatedAt: Date.now(),
            messages: activeMessages,
          });
        } else if (event.type === "tool_approval") {
          pendingApprovalResolvers.current.set(event.toolCallId, event.resolve);
        } else if (event.type === "tool_result") {
          const toolCalls = (assistantMessage.toolCalls || []).map((tc) =>
            tc.toolCallId === event.toolCallId
              ? {
                  ...tc,
                  result: event.result,
                  status: (event.error ? "failed" : "completed") as ToolCallRecord["status"],
                  error: event.error,
                }
              : tc
          );
          assistantMessage = {
            ...assistantMessage,
            toolCalls,
          };
          activeMessages = [...messagesWithUser, assistantMessage];
          onSaveConversation({
            ...updatedConv,
            updatedAt: Date.now(),
            messages: activeMessages,
          });
        }
      }
    } catch (err: any) {
      if (err.name !== "AbortError") {
        const mapped = mapProviderError(err);
        setCurrentError(mapped);
      }
    } finally {
      setIsStreaming(false);
      abortControllerRef.current = null;
    }
  };

  const handleRetry = () => {
    if (lastUserText) {
      sendMessage(lastUserText);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-50 dark:bg-slate-950 overflow-hidden transition-colors duration-150">
      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto px-4 md:px-8 py-4">
        <div className="max-w-4xl mx-auto">
          {!conversation || conversation.messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center min-h-[50vh] text-center p-8 space-y-3">
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 rounded-2xl flex items-center justify-center font-bold text-xl shadow-sm">
                AI
              </div>
              <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                Welcome to your Career Assistant
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md">
                Get advice on vacancy requirements, polish your CV, simulate mock interview questions, and tailor your application materials.
              </p>
            </div>
          ) : (
            conversation.messages.map((msg) => (
              <MessageBubble
                key={msg.id}
                message={msg}
                onApproveTool={handleApproveTool}
                onDenyTool={handleDenyTool}
              />
            ))
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Footer Area with Error, Composer and Notice */}
      <div className="border-t border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-950 transition-colors">
        <ErrorBanner
          error={currentError}
          onRetry={handleRetry}
          onDismiss={() => setCurrentError(null)}
          onOpenSettings={onOpenSettings}
        />

        <Composer
          onSend={sendMessage}
          onStop={handleStop}
          isStreaming={isStreaming}
          disabled={disabled}
        />
      </div>
    </div>
  );
}
