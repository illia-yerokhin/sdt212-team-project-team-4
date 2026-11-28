"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Conversation } from "@/lib/types";
import { ConfirmDialog } from "./ConfirmDialog";
import { Plus, Trash2, MessageSquare, Settings as SettingsIcon, Sun, Moon, FileText, BriefcaseBusiness } from "lucide-react";

interface ConversationListProps {
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  onClearAll: (options: { removeKey: boolean }) => void;
  onOpenSettings: () => void;
  theme?: "light" | "dark";
  onToggleTheme?: () => void;
}

export function ConversationList({
  conversations,
  activeId,
  onSelect,
  onNew,
  onDelete,
  onClearAll,
  onOpenSettings,
  theme = "light",
  onToggleTheme,
}: ConversationListProps) {
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [isClearAllOpen, setIsClearAllOpen] = useState(false);
  const [removeKeyToo, setRemoveKeyToo] = useState(false);

  const closeClearAll = () => {
    setIsClearAllOpen(false);
    setRemoveKeyToo(false);
  };

  return (
    <aside className="w-[85vw] max-w-xs md:w-64 lg:w-72 md:max-w-none bg-slate-100 dark:bg-slate-900 text-slate-800 dark:text-slate-200 flex flex-col h-full border-r border-slate-200 dark:border-slate-800 transition-colors duration-150">
      {/* Top Header */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
        <h1 className="font-semibold text-base text-slate-900 dark:text-white flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          <span>Job Assistant</span>
        </h1>
        <div className="flex items-center gap-1">
          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition"
              title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
              aria-label="Toggle color theme"
            >
              {theme === "dark" ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
            </button>
          )}
          <button
            type="button"
            onClick={onOpenSettings}
            className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition"
            title="Settings"
            aria-label="Open settings"
          >
            <SettingsIcon className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* New Chat & CV Builder Buttons */}
      <div className="p-3 space-y-2">
        <button
          type="button"
          onClick={onNew}
          className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-xl transition shadow-sm text-sm"
        >
          <Plus className="w-4 h-4" />
          <span>New Chat</span>
        </button>

        <Link
          href="/cv"
          className="w-full flex items-center justify-center gap-2 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/80 text-slate-700 dark:text-slate-200 font-medium py-2 px-4 rounded-xl transition border border-slate-200/80 dark:border-slate-700 text-sm shadow-sm"
          title="Open Local CV & Profile Builder"
        >
          <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          <span>CV & Profile Builder</span>
        </Link>
        <Link href="/jobs" className="w-full flex items-center justify-center gap-2 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/80 text-slate-700 dark:text-slate-200 font-medium py-2 px-4 rounded-xl transition border border-slate-200/80 dark:border-slate-700 text-sm shadow-sm">
          <BriefcaseBusiness className="w-4 h-4 text-blue-600 dark:text-blue-400" /><span>DOU vacancies</span>
        </Link>
      </div>

      {/* Conversations List */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-2 py-1 space-y-1">
        {conversations.length === 0 ? (
          <div className="text-center text-xs text-slate-400 dark:text-slate-500 py-8 px-4">
            No conversations yet. Start a new chat!
          </div>
        ) : (
          conversations.map((conv) => {
            const isActive = conv.id === activeId;
            const formattedDate = new Date(conv.updatedAt).toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
            });

            return (
              <div
                key={conv.id}
                className={`group flex items-center justify-between px-3 py-2.5 rounded-xl text-sm cursor-pointer transition ${
                  isActive
                    ? "bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-400 font-medium shadow-sm border border-slate-200/80 dark:border-transparent"
                    : "text-slate-700 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-200"
                }`}
                onClick={() => onSelect(conv.id)}
              >
                <div className="truncate flex-1 pr-2">
                  <div className="truncate text-xs font-normal text-slate-800 dark:text-slate-200">{conv.title || "New Chat"}</div>
                  <div className="text-[10px] text-slate-400 dark:text-slate-500">{formattedDate}</div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteTargetId(conv.id);
                  }}
                  className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-500 rounded transition"
                  title="Delete chat"
                  aria-label={`Delete conversation ${conv.title}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Footer with Clear All */}
      {conversations.length > 0 && (
        <div className="p-3 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setIsClearAllOpen(true)}
            className="w-full text-xs text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 py-1.5 transition text-center"
          >
            Clear all conversations
          </button>
        </div>
      )}

      {/* Delete One Confirm Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deleteTargetId)}
        title="Delete Conversation"
        message="Are you sure you want to delete this conversation? This action cannot be undone."
        confirmLabel="Delete"
        onConfirm={() => {
          if (deleteTargetId) {
            onDelete(deleteTargetId);
            setDeleteTargetId(null);
          }
        }}
        onCancel={() => setDeleteTargetId(null)}
      />

      {/* Clear All Confirm Dialog */}
      <ConfirmDialog
        isOpen={isClearAllOpen}
        title="Clear All Conversations"
        message="Are you sure you want to delete all your conversations? All stored chat history, quizzes, saved context materials and saved DOU vacancies in this browser will be wiped. Your CV profile is kept (delete it on the CV page)."
        confirmLabel="Clear All"
        onConfirm={() => {
          onClearAll({ removeKey: removeKeyToo });
          closeClearAll();
        }}
        onCancel={closeClearAll}
      >
        <label className="flex items-start gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={removeKeyToo}
            onChange={(e) => setRemoveKeyToo(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 dark:border-slate-600 text-rose-600 focus:ring-2 focus:ring-rose-500"
          />
          <span>Also remove my OpenRouter API key from this browser</span>
        </label>
      </ConfirmDialog>
    </aside>
  );
}
