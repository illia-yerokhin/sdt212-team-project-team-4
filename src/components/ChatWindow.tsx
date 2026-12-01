"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { Conversation, Message, ChatError, ToolCallRecord, needsApproval } from "@/lib/types";
import { Responder } from "@/lib/responder";
import { trimHistory } from "@/lib/limits";
import { MessageBubble } from "./MessageBubble";
import { Composer } from "./Composer";
import { ErrorBanner } from "./ErrorBanner";
import { mapProviderError } from "@/lib/errors";
import { getSettings } from "@/lib/settings";
import { useContextLibrary } from "@/hooks/useContextLibrary";
import { ContextPanel } from "./context/ContextPanel";
import { AttachedChips } from "./context/AttachedChips";
import { PROFILE_SOURCE_ID } from "@/lib/context/schema";
import { QuizActions, QuizActionsContext } from "./quiz/QuizToolCard";
import { conversationStorage } from "@/lib/storage";
import { fetchLinkViaServer } from "@/lib/context/fetchLinkClient";
import { finalizeProcess, moveTextToProcess } from "@/lib/agentProcess";
import { ChatScrollContext } from "./chatScroll";
import { CareerSkillControls } from "./CareerSkillControls";
import { CareerSelectionSchema, careerMessageContext, sameCareerContext, type CareerSelection, type CareerTask } from "@/lib/skills/context";
import { prepareCareerTask } from "@/lib/skills/clientContext";
import { citedEvidence } from "@/lib/skills/evidence";
import { DEFAULT_TITLE, normalizeTitle } from "@/lib/conversationTitle";

interface ActiveStream {
  controller: AbortController;
  /** Approvals this stream is waiting for, so Stop denies only its own. */
  toolCallIds: Set<string>;
}

interface ChatWindowProps {
  conversation: Conversation | null;
  responder: Responder;
  disabled?: boolean;
  onSaveConversation: (conv: Conversation, options?: { keepTitle?: boolean }) => void;
  onRenameConversation: (id: string, newTitle: string) => boolean;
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
  // Each conversation streams on its own: a reply in one chat neither blocks another
  // chat nor can be stopped from it.
  const streamsRef = useRef<Map<string, ActiveStream>>(new Map());
  const [streamingIds, setStreamingIds] = useState<ReadonlySet<string>>(new Set());
  const [errors, setErrors] = useState<Readonly<Record<string, ChatError | null>>>({});
  const lastUserTextRef = useRef<Map<string, string>>(new Map());
  const pendingApprovalResolvers = useRef<Map<string, (approved: boolean) => void>>(new Map());
  const isStreaming = Boolean(conversation && streamingIds.has(conversation.id));
  const currentError = conversation ? errors[conversation.id] ?? null : null;
  const setErrorFor = (conversationId: string, error: ChatError | null) =>
    setErrors((prev) => ({ ...prev, [conversationId]: error }));

  /** Ends one conversation's stream: denies its open approvals and frees the chat. */
  const endStream = (conversationId: string, stream: ActiveStream) => {
    for (const id of stream.toolCallIds) {
      pendingApprovalResolvers.current.get(id)?.(false);
      pendingApprovalResolvers.current.delete(id);
    }
    // A newer stream may already run in this chat after a Stop; leave it alone.
    if (streamsRef.current.get(conversationId) !== stream) return;
    streamsRef.current.delete(conversationId);
    setStreamingIds((prev) => {
      const next = new Set(prev);
      next.delete(conversationId);
      return next;
    });
  };
  const [isContextOpen, setIsContextOpen] = useState(false);
  const library = useContextLibrary(conversation?.id ?? null);
  const savedSelection = CareerSelectionSchema.safeParse(conversation?.careerSelection);
  const selection = savedSelection.success ? savedSelection.data : null;
  const changeSelection = (next: CareerSelection | null) => {
    if (!conversation || isStreaming) return;
    onSaveConversation({ ...conversation, careerSelection: next ?? undefined, updatedAt: Date.now() }, { keepTitle: true });
  };

  // Follow new content only while the user is at the bottom. Only the message list is
  // scrolled: scrollIntoView would also scroll the page's overflow-hidden ancestors and
  // push the whole layout up.
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const followRef = useRef(true);
  const FOLLOW_THRESHOLD_PX = 80;

  const handleScroll = () => {
    const el = scrollAreaRef.current;
    if (!el) return;
    followRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < FOLLOW_THRESHOLD_PX;
  };

  const scrollContext = useMemo(() => ({ pauseAutoScroll: () => { followRef.current = false; } }), []);

  useEffect(() => {
    followRef.current = true;
  }, [conversation?.id]);

  useEffect(() => {
    const el = scrollAreaRef.current;
    if (!el || !followRef.current) return;
    el.scrollTop = el.scrollHeight;
  }, [conversation?.messages, isStreaming]);

  const handleStop = () => {
    if (!conversation) return;
    const stream = streamsRef.current.get(conversation.id);
    if (!stream) return;
    stream.controller.abort();
    endStream(conversation.id, stream);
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
    if (!conversation || streamsRef.current.has(conversation.id)) return;
    const conversationId = conversation.id;
    setErrorFor(conversationId, null);
    lastUserTextRef.current.set(conversationId, text);
    let careerTask: CareerTask | undefined;
    try { careerTask = selection ? prepareCareerTask(selection) : undefined; }
    catch (failure) {
      setErrorFor(conversationId, { kind: "validation_error", message: failure instanceof Error ? failure.message : "The career skill inputs are incomplete." });
      return;
    }
    const career = careerTask ? careerMessageContext(careerTask) : undefined;

    // 1. Create user message
    const userMessage: Message = {
      id: `msg_u_${Date.now()}`,
      role: "user",
      content: text,
      createdAt: Date.now(),
      career,
    };

    // Name an untitled chat after its first message; a title the user set is kept.
    let updatedTitle = conversation.title;
    if (conversation.title === DEFAULT_TITLE) {
      updatedTitle = normalizeTitle(text.slice(0, 32) + (text.length > 32 ? "..." : "")) ?? DEFAULT_TITLE;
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
      career,
    };

    let activeMessages = [...messagesWithUser, assistantMessage];
    // Saves during the reply keep the latest title, so a rename made meanwhile sticks.
    const saveReply = (messages: Message[]) =>
      onSaveConversation({ ...updatedConv, updatedAt: Date.now(), messages }, { keepTitle: true });
    saveReply(activeMessages);

    // Sending a message means the user wants to see the reply.
    followRef.current = true;
    const controller = new AbortController();
    const stream: ActiveStream = { controller, toolCallIds: new Set() };
    streamsRef.current.set(conversationId, stream);
    setStreamingIds((prev) => new Set(prev).add(conversationId));

    try {
      const historyToPass = trimHistory(messagesWithUser.filter((message) => sameCareerContext(message.career, career)));
      const executionContext = {
        careerTask,
        signal: controller.signal,
        conversationId: conversation.id,
        lastUserText: text,
        onRenameConversation: (newTitle: string) => {
          if (!onRenameConversation(conversation.id, newTitle)) throw new Error("The title is empty.");
        },
      };

      for await (const event of responder({
        history: historyToPass,
        signal: controller.signal,
        context: executionContext,
      })) {
        if (controller.signal.aborted) break;

        if (event.type === "sources") {
          const sources = new Map((assistantMessage.sources ?? []).map((source) => [source.sourceId, source]));
          event.sources.forEach((source) => sources.set(source.sourceId, source));
          assistantMessage = { ...assistantMessage, sources: [...sources.values()] };
          activeMessages = [...messagesWithUser, assistantMessage];
          saveReply(activeMessages);
        } else if (event.type === "text") {
          assistantMessage = {
            ...assistantMessage,
            content: assistantMessage.content + event.text,
          };
          activeMessages = [...messagesWithUser, assistantMessage];
          saveReply(activeMessages);
        } else if (event.type === "tool_call") {
          const newToolCall: ToolCallRecord = {
            toolCallId: event.toolCallId,
            toolName: event.toolName,
            args: event.args,
            risk: event.risk,
            status: needsApproval(event.risk) ? "pending_approval" : "executing",
            tainted: event.tainted,
          };
          // Text written before a tool call is a step note, not the final answer.
          assistantMessage = moveTextToProcess(assistantMessage);
          assistantMessage = {
            ...assistantMessage,
            toolCalls: [...(assistantMessage.toolCalls || []), newToolCall],
          };
          activeMessages = [...messagesWithUser, assistantMessage];
          saveReply(activeMessages);
        } else if (event.type === "tool_approval") {
          pendingApprovalResolvers.current.set(event.toolCallId, event.resolve);
          stream.toolCallIds.add(event.toolCallId);
        } else if (event.type === "tool_result") {
          const toolCalls = (assistantMessage.toolCalls || []).map((tc) =>
            tc.toolCallId === event.toolCallId
              ? {
                  ...tc,
                  result: event.result,
                  status: (event.denied ? "denied" : event.error ? "failed" : "completed") as ToolCallRecord["status"],
                  error: event.error,
                }
              : tc
          );
          assistantMessage = {
            ...assistantMessage,
            toolCalls,
          };
          activeMessages = [...messagesWithUser, assistantMessage];
          saveReply(activeMessages);
        }
      }
    } catch (err: any) {
      if (err.name !== "AbortError") {
        const mapped = mapProviderError(err, undefined, getSettings().connection.kind === "custom");
        setErrorFor(conversationId, mapped);
      }
    } finally {
      // No text after the last tool step: the last note was the answer.
      let finalized = finalizeProcess(assistantMessage);
      // Keep the CV evidence the answer cited, so its references render as readable chips.
      const cited = careerTask?.profile ? citedEvidence(finalized.content, careerTask.profile.evidence) : [];
      if (cited.length) finalized = { ...finalized, cvEvidence: cited };
      if (finalized !== assistantMessage) {
        assistantMessage = finalized;
        activeMessages = [...messagesWithUser, assistantMessage];
        saveReply(activeMessages);
      }
      endStream(conversationId, stream);
    }
  };

  // Quiz cards append the submitted answers and the evaluation as normal messages,
  // so follow-up questions work with the existing history. Storage is read at append
  // time, so this stays correct if the user switched conversations meanwhile.
  const quizActions: QuizActions = {
    canAct: !disabled && !isStreaming,
    appendExchange: (conversationId, userText, assistantText) => {
      const target = conversationStorage.get(conversationId) as Conversation | null;
      if (!target) return;
      const now = Date.now();
      onSaveConversation({
        ...target,
        updatedAt: now,
        messages: [
          ...target.messages,
          { id: `msg_u_quiz_${now}`, role: "user", content: userText, createdAt: now },
          { id: `msg_a_quiz_${now}`, role: "assistant", content: assistantText, createdAt: now + 1 },
        ],
      });
    },
    sendMessage: (text) => {
      if (!disabled && !isStreaming) sendMessage(text);
    },
  };

  const handleRetry = () => {
    const lastUserText = conversation ? lastUserTextRef.current.get(conversation.id) : undefined;
    if (lastUserText) {
      sendMessage(lastUserText);
    }
  };

  const careerControls = (
    <CareerSkillControls
      selection={selection}
      onChange={changeSelection}
      onStart={() => { void sendMessage(selection?.skillName === "cv-vacancy-match" ? "Compare my saved CV with the selected vacancy. Show evidence for each requirement and practical next steps." : "Start a mock interview for the selected vacancy. Give a short practice plan, then ask me one question and wait for my answer."); }}
      isStreaming={isStreaming}
      canStart={!disabled}
    />
  );

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-slate-50 dark:bg-slate-950 overflow-clip transition-colors duration-150">
      {/* Messages Scroll Area */}
      <div ref={scrollAreaRef} onScroll={handleScroll} className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 sm:px-4 md:px-8 py-4">
        <div className="max-w-4xl 2xl:max-w-5xl mx-auto">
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
            <ChatScrollContext.Provider value={scrollContext}>
            <QuizActionsContext.Provider value={quizActions}>
              {conversation.messages.map((msg, i) => (
                <MessageBubble
                  key={msg.id}
                  message={msg}
                  onApproveTool={handleApproveTool}
                  onDenyTool={handleDenyTool}
                  isStreaming={isStreaming && i === conversation.messages.length - 1 && msg.role === "assistant"}
                />
              ))}
            </QuizActionsContext.Provider>
            </ChatScrollContext.Provider>
          )}
        </div>
      </div>

      {/* Footer Area with Error, Composer and Notice */}
      <div className="border-t border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-950 transition-colors">
        <ErrorBanner
          error={currentError}
          onRetry={handleRetry}
          onDismiss={() => { if (conversation) setErrorFor(conversation.id, null); }}
          onOpenSettings={onOpenSettings}
        />

        {conversation && !selection && (
          <AttachedChips
            items={library.attachedSources.map((s) => ({ id: s.id, title: s.title, kind: s.kind, chars: s.text.length }))}
            libraryCount={library.sources.filter((s) => s.id !== PROFILE_SOURCE_ID).length}
            onDetach={(id) => library.toggleAttach(id, false)}
            onOpenPanel={() => setIsContextOpen(true)}
            extra={careerControls}
          />
        )}
        {/* In a career skill, Context attachments are not used: only the skill chip is shown. */}
        {conversation && selection && (
          <div className="w-full max-w-4xl mx-auto px-4 pt-3 flex flex-wrap items-center gap-1.5">{careerControls}</div>
        )}

        <Composer
          onSend={sendMessage}
          onStop={handleStop}
          isStreaming={isStreaming}
          disabled={disabled}
        />
      </div>

      <ContextPanel
        isOpen={isContextOpen && !!conversation}
        onClose={() => setIsContextOpen(false)}
        sources={library.sources}
        attachedIds={library.attachedIds}
        shareProfile={library.shareProfile}
        profileAvailable={library.profileAvailable}
        onToggleShareProfile={library.setShareProfile}
        onToggleAttach={library.toggleAttach}
        onDelete={library.remove}
        onSave={library.save}
        onFetchLink={fetchLinkViaServer}
      />
    </div>
  );
}
