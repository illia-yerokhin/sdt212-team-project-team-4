"use client";

import React from "react";
import { ToolCallRecord } from "@/lib/types";
import { ToolCallCard } from "./ToolCallCard";
import { SourceToolCard } from "./context/SourceToolCard";
import { QuizToolCard } from "./quiz/QuizToolCard";

export interface ToolCardProps {
  toolCall: ToolCallRecord;
  onApprove?: () => void;
  onDenyTool?: () => void;
}

/**
 * Custom cards per tool name. Tools not listed render as the generic ToolCallCard.
 * Features add their own entries here (job-context, quiz).
 */
const TOOL_CARDS: Record<string, React.ComponentType<{ toolCall: ToolCallRecord }>> = {
  list_context_sources: SourceToolCard,
  get_context_source: SourceToolCard,
  create_quiz: QuizToolCard,
};

export function registerToolCard(toolName: string, component: React.ComponentType<{ toolCall: ToolCallRecord }>) {
  TOOL_CARDS[toolName] = component;
}

export function ToolCard({ toolCall, onApprove, onDenyTool }: ToolCardProps) {
  const Custom = TOOL_CARDS[toolCall.toolName];
  // Write tools always keep the generic card, so the approval UI is never replaced.
  if (Custom && toolCall.risk === "read") return <Custom toolCall={toolCall} />;
  return <ToolCallCard toolCall={toolCall} onApprove={onApprove} onDeny={onDenyTool} />;
}
