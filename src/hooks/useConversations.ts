"use client";

import { useState, useEffect, useCallback } from "react";
import { Conversation, Message } from "@/lib/types";
import { conversationStorage } from "@/lib/storage";
import { sourceStore } from "@/lib/context/sourceStore";
import { quizStore } from "@/lib/quiz/quizStore";
import { clearAllLocalData } from "@/lib/clearAllData";
import { settleStaleApprovals } from "@/lib/staleApprovals";

export function useConversations() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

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
      title: "New Conversation",
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messages: [],
    };
    conversationStorage.save(newConv);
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

  const saveConversation = useCallback((updated: Conversation) => {
    conversationStorage.save(updated);
    setConversations((prev) => {
      const exists = prev.some((c) => c.id === updated.id);
      if (exists) {
        return prev.map((c) => (c.id === updated.id ? updated : c)).sort((a, b) => b.updatedAt - a.updatedAt);
      }
      return [updated, ...prev].sort((a, b) => b.updatedAt - a.updatedAt);
    });
  }, []);

  const renameConversation = useCallback((id: string, newTitle: string) => {
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id === id) {
          const updated = { ...c, title: newTitle.trim(), updatedAt: Date.now() };
          conversationStorage.save(updated);
          return updated;
        }
        return c;
      })
    );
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
