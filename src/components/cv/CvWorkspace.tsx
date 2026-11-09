"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useProfile } from "@/hooks/useProfile";
import { CvEditor } from "./CvEditor";
import { CvPreview } from "./CvPreview";
import { AiViewPanel } from "./AiViewPanel";
import { ImportExportMenu } from "./ImportExportMenu";
import { FileText, Eye, ShieldCheck, MessageSquare, Check, Loader2, AlertTriangle, ArrowLeft } from "lucide-react";

export function CvWorkspace() {
  const {
    profile,
    isLoaded,
    isCorrupted,
    isSaved,
    isFullNameValid,
    updatePersonalInfo,
    addLink,
    updateLink,
    removeLink,
    addSection,
    removeSection,
    renameSection,
    toggleSectionPrivacy,
    reorderSection,
    addEntry,
    updateEntryField,
    removeEntry,
    reorderEntry,
    replaceProfile,
    resetProfile,
  } = useProfile();

  // Mobile / Desktop View Mode: "editor" | "preview" | "ai_view"
  const [activeTab, setActiveTab] = useState<"editor" | "preview" | "ai_view">("editor");
  const [desktopRightTab, setDesktopRightTab] = useState<"preview" | "ai_view">("preview");

  if (!isLoaded) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-500 text-sm">
        Loading CV Profile...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-150">
      {/* Top Navigation & Action Header */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 md:px-8 py-3 transition-colors">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition bg-slate-100 dark:bg-slate-800 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700"
              title="Return to Career Chat"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Chat</span>
            </Link>

            <div className="h-4 w-px bg-slate-300 dark:bg-slate-700 hidden sm:block" />

            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <h1 className="font-semibold text-base text-slate-900 dark:text-white">
                CV & Profile Creator
              </h1>
            </div>

            {/* Autosave status indicator */}
            <div className="hidden sm:flex items-center gap-1 text-[11px] text-slate-400 pl-2">
              {isSaved ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Saved locally</span>
                </>
              ) : (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-500" />
                  <span>Saving...</span>
                </>
              )}
            </div>
          </div>

          <ImportExportMenu
            profile={profile}
            isFullNameValid={isFullNameValid}
            onImportProfile={replaceProfile}
            onDeleteProfile={resetProfile}
          />
        </div>
      </header>

      {/* Corrupted Storage Alert */}
      {isCorrupted && (
        <div className="max-w-7xl mx-auto px-4 mt-4 w-full">
          <div className="bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 rounded-2xl p-4 flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
              <div className="text-xs text-amber-900 dark:text-amber-200">
                <span className="font-semibold">Corrupted profile data detected in local storage.</span>
                <p className="mt-0.5">
                  The stored profile data could not be parsed. You can reset to start a fresh profile.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={resetProfile}
              className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-medium flex-shrink-0"
            >
              Start New Profile
            </button>
          </div>
        </div>
      )}

      {/* Informative Privacy & Format Notice (AC-14) */}
      <div className="max-w-7xl mx-auto px-4 md:px-8 pt-3 pb-1 w-full text-[11px] text-slate-500 dark:text-slate-400">
        <div className="bg-slate-100/70 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2">
          <span>
            🔒 <strong>Local only:</strong> Profile data lives strictly in your browser. Privacy marks only apply when sending data to AI features.
          </span>
          <span className="text-slate-400">
            Europass-style structured layout (not an official Europass document).
          </span>
        </div>
      </div>

      {/* Mobile Tab Switcher (< 1024px) */}
      <div className="lg:hidden px-4 pt-3">
        <div className="flex bg-slate-200 dark:bg-slate-800 p-1 rounded-xl text-xs font-medium">
          <button
            type="button"
            onClick={() => setActiveTab("editor")}
            className={`flex-1 py-1.5 rounded-lg transition text-center ${
              activeTab === "editor"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm font-semibold"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            Editor
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("preview")}
            className={`flex-1 py-1.5 rounded-lg transition text-center ${
              activeTab === "preview"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm font-semibold"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            CV Preview
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("ai_view")}
            className={`flex-1 py-1.5 rounded-lg transition text-center ${
              activeTab === "ai_view"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm font-semibold"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            What AI Sees
          </button>
        </div>
      </div>

      {/* Main Workspace Area */}
      <main className="flex-1 max-w-7xl mx-auto px-4 md:px-8 py-5 w-full">
        {/* Mobile View Switching */}
        <div className="lg:hidden">
          {activeTab === "editor" && (
            <CvEditor
              profile={profile}
              onUpdatePersonalInfo={updatePersonalInfo}
              onAddLink={addLink}
              onUpdateLink={updateLink}
              onRemoveLink={removeLink}
              onAddSection={addSection}
              onRemoveSection={removeSection}
              onRenameSection={renameSection}
              onToggleSectionPrivacy={toggleSectionPrivacy}
              onReorderSection={reorderSection}
              onAddEntry={addEntry}
              onUpdateEntryField={updateEntryField}
              onRemoveEntry={removeEntry}
              onReorderEntry={reorderEntry}
            />
          )}

          {activeTab === "preview" && <CvPreview profile={profile} />}

          {activeTab === "ai_view" && <AiViewPanel profile={profile} />}
        </div>

        {/* Desktop Split View (>= 1024px) */}
        <div className="hidden lg:grid lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Editor (7 cols) */}
          <div className="lg:col-span-7">
            <CvEditor
              profile={profile}
              onUpdatePersonalInfo={updatePersonalInfo}
              onAddLink={addLink}
              onUpdateLink={updateLink}
              onRemoveLink={removeLink}
              onAddSection={addSection}
              onRemoveSection={removeSection}
              onRenameSection={renameSection}
              onToggleSectionPrivacy={toggleSectionPrivacy}
              onReorderSection={reorderSection}
              onAddEntry={addEntry}
              onUpdateEntryField={updateEntryField}
              onRemoveEntry={removeEntry}
              onReorderEntry={reorderEntry}
            />
          </div>

          {/* Right Column: Preview / AI View Switcher (5 cols, sticky) */}
          <div className="lg:col-span-5 sticky top-20 space-y-3">
            <div className="flex bg-slate-200 dark:bg-slate-800 p-1 rounded-xl text-xs font-medium">
              <button
                type="button"
                onClick={() => setDesktopRightTab("preview")}
                className={`flex-1 py-1.5 flex items-center justify-center gap-1.5 rounded-lg transition ${
                  desktopRightTab === "preview"
                    ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm font-semibold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Live CV Preview</span>
              </button>
              <button
                type="button"
                onClick={() => setDesktopRightTab("ai_view")}
                className={`flex-1 py-1.5 flex items-center justify-center gap-1.5 rounded-lg transition ${
                  desktopRightTab === "ai_view"
                    ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm font-semibold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>What the AI Sees</span>
              </button>
            </div>

            <div className="max-h-[calc(100vh-140px)] overflow-y-auto rounded-2xl">
              {desktopRightTab === "preview" ? (
                <CvPreview profile={profile} />
              ) : (
                <AiViewPanel profile={profile} />
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
