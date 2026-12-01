"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Conversation, Message } from "@/lib/types";
import { conversationStorage } from "@/lib/storage";
import { sourceStore } from "@/lib/context/sourceStore";
import { quizStore } from "@/lib/quiz/quizStore";
import { clearAllLocalData } from "@/lib/clearAllData";
import { settleStaleApprovals } from "@/lib/staleApprovals";
import { DEFAULT_TITLE, normalizeTitle } from "@/lib/conversationTitle";

export interface SaveOptions {
  /**
   * Keep the latest title instead of the one in the saved object. A reply in progress
   * saves from a snapshot taken when it started; without this, those saves would undo
   * a rename made meanwhile (by the user or by rename_conversation).
   */
  keepTitle?: boolean;
}

export function useConversations() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  // Latest title per conversation, read by saves that keep the title.
  const titlesRef = useRef<Map<string, string>>(new Map());

  // Load from storage on mount
  useEffect(() => {
    try {
      const stored = conversationStorage.list() as Conversation[];
      // An approval left open before a reload can never run; show it as denied.
      const list = settleStaleApprovals(stored);
      if (list !== stored) {
        list.forEach((conv, i) => {
          if (conv !== stored[i]) conversationStorage.save(conv);
        });
      }
      list.forEach((conv) => titlesRef.current.set(conv.id, conv.title));
      setConversations(list);
      if (list.length > 0) {
        setActiveConversationId(list[0].id);
      }
    } catch {
      setConversations([]);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  const activeConversation = conversations.find((c) => c.id === activeConversationId) || null;

  const createConversation = useCallback((): string => {
    const id = `conv_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const newConv: Conversation = {
      id,
      title: DEFAULT_TITLE,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messages: [],
    };
    conversationStorage.save(newConv);
    titlesRef.current.set(id, newConv.title);
    setConversations((prev) => [newConv, ...prev]);
    setActiveConversationId(id);
    return id;
  }, []);

  const selectConversation = useCallback((id: string) => {
    setActiveConversationId(id);
  }, []);

  const deleteConversation = useCallback((id: string) => {
    conversationStorage.delete(id);
    sourceStore.forgetConversation(id);
    quizStore.deleteByConversation(id);
    setConversations((prev) => {
      const filtered = prev.filter((c) => c.id !== id);
      if (activeConversationId === id) {
        setActiveConversationId(filtered.length > 0 ? filtered[0].id : null);
      }
      return filtered;
    });
  }, [activeConversationId]);

  const clearAllConversations = useCallback(() => {
    // Conversations, Context materials, quizzes and saved vacancies; the CV profile
    // has its own "Delete profile" button.
    clearAllLocalData();
    setConversations([]);
    setActiveConversationId(null);
  }, []);

  const saveConversation = useCallback((conv: Conversation, options: SaveOptions = {}) => {
    const latestTitle = options.keepTitle ? titlesRef.current.get(conv.id) : undefined;
    const updated = latestTitle !== undefined && latestTitle !== conv.title ? { ...conv, title: latestTitle } : conv;
    titlesRef.current.set(updated.id, updated.title);
    conversationStorage.save(updated);
    setConversations((prev) => {
      const exists = prev.some((c) => c.id === updated.id);
      if (exists) {
        return prev.map((c) => (c.id === updated.id ? updated : c)).sort((a, b) => b.updatedAt - a.updatedAt);
      }
      return [updated, ...prev].sort((a, b) => b.updatedAt - a.updatedAt);
    });
  }, []);

  /** Renames a conversation; returns false when the title is empty after cleaning. */
  const renameConversation = useCallback((id: string, newTitle: string): boolean => {
    const title = normalizeTitle(newTitle);
    if (!title) return false;
    titlesRef.current.set(id, title);
    // Read the stored copy: it holds messages a reply in progress saved after the last render.
    const stored = conversationStorage.get(id) as Conversation | null;
    if (stored) conversationStorage.save({ ...stored, title });
    setConversations((prev) => prev.map((c) => (c.id === id ? { ...c, title } : c)));
    return true;
  }, []);

  return {
    conversations,
    activeConversationId,
    activeConversation,
    isLoaded,
    createConversation,
    selectConversation,
    deleteConversation,
    clearAllConversations,
    saveConversation,
    renameConversation,
  };
}
