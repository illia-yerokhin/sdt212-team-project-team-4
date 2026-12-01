"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useConversations } from "@/hooks/useConversations";
import { useApiKey } from "@/hooks/useApiKey";
import { useTheme } from "@/hooks/useTheme";
import { ConversationList } from "@/components/ConversationList";
import { ChatWindow } from "@/components/ChatWindow";
import { ApiKeyGate } from "@/components/ApiKeyGate";
import { SettingsDialog } from "@/components/SettingsDialog";
import { PrivacyNotice } from "@/components/PrivacyNotice";
import { agentResponder } from "@/lib/agentResponder";
import { Menu, X, Sun, Moon } from "lucide-react";

// Seam: agentResponder handles OpenRouter streaming & tools
const activeResponder = agentResponder;

export default function Home() {
  const {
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
  } = useConversations();

  const {
    hasKey,
    maskedKey,
    isRemembered,
    isTesting,
    testError,
    isInitialized,
    testAndSaveKey,
    removeApiKey,
  } = useApiKey();

  const { theme, toggleTheme, mounted } = useTheme();

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // If conversation list is loaded but no conversation is selected, create or select one
  React.useEffect(() => {
    if (isLoaded && conversations.length === 0) {
      createConversation();
    }
  }, [isLoaded, conversations.length, createConversation]);

  if (!isLoaded || !isInitialized || !mounted) {
    return (
      <div className="flex h-dvh items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-500 text-sm">
        Loading assistant...
      </div>
    );
  }

  return (
    <div className="fixed inset-0 flex overflow-clip bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans transition-colors duration-150">
      {/* Mobile Sidebar Overlay */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar (Desktop + Mobile Drawer) */}
      <div
        className={`fixed inset-y-0 left-0 z-50 transform md:relative md:translate-x-0 transition-transform duration-200 ease-in-out ${
          isMobileMenuOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        <ConversationList
          conversations={conversations}
          activeId={activeConversationId}
          onSelect={(id) => {
            selectConversation(id);
            setIsMobileMenuOpen(false);
          }}
          onNew={() => {
            createConversation();
            setIsMobileMenuOpen(false);
          }}
          onDelete={deleteConversation}
          onRename={renameConversation}
          onClearAll={({ removeKey }) => {
            clearAllConversations();
            if (removeKey) removeApiKey();
          }}
          onOpenSettings={() => setIsSettingsOpen(true)}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      </div>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-h-0 min-w-0 overflow-clip bg-white dark:bg-slate-950 transition-colors duration-150">
        {/* Mobile Header Bar */}
        <header className="flex md:hidden items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-white transition-colors">
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="p-1 rounded text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            aria-label="Toggle navigation menu"
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <span className="flex-1 min-w-0 px-2 text-center font-semibold text-sm truncate">
            {activeConversation?.title || "Job Search Assistant"}
          </span>
          <div className="flex items-center gap-2">
            <Link href="/jobs" className="text-xs text-blue-600 dark:text-blue-400 font-medium bg-slate-200/60 dark:bg-slate-800 px-2 py-1 rounded-lg">Jobs</Link>
            <Link
              href="/cv"
              className="text-xs text-blue-600 dark:text-blue-400 font-medium bg-slate-200/60 dark:bg-slate-800 px-2 py-1 rounded-lg"
              title="CV Builder"
            >
              CV
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              className="p-1 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
              title="Toggle theme"
            >
              {theme === "dark" ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              className="text-xs text-blue-600 dark:text-blue-400 font-medium"
            >
              Settings
            </button>
          </div>
        </header>

        {/* Top Privacy Notice */}
        <div className="border-b border-slate-200 dark:border-slate-800/80 bg-slate-50 dark:bg-slate-950 transition-colors">
          <PrivacyNotice />
        </div>

        {/* First-Run API Key Gate (when no key saved) */}
        {!hasKey && (
          <div className="px-4 py-2 flex-shrink-0">
            <ApiKeyGate
              onSaveKey={testAndSaveKey}
              isTesting={isTesting}
              testError={testError}
              onConfigure={() => setIsSettingsOpen(true)}
            />
          </div>
        )}

        {/* Chat Window */}
        <div className="flex-1 min-h-0 flex flex-col overflow-clip">
          <ChatWindow
            conversation={activeConversation}
            responder={activeResponder}
            disabled={!hasKey}
            onSaveConversation={saveConversation}
            onRenameConversation={renameConversation}
            onOpenSettings={() => setIsSettingsOpen(true)}
          />
        </div>

        {/* Settings Dialog */}
        <SettingsDialog
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
          maskedKey={maskedKey}
          isRemembered={isRemembered}
          onRemoveKey={removeApiKey}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      </main>
    </div>
  );
}
