"use client";

import React, { useState } from "react";
import { CvSection, CvEntry, PrivacyUpdate } from "@/lib/cv/schema";
import { EntryEditor } from "./EntryEditor";
import { PrivacyToggle } from "./PrivacyToggle";
import { ArrowUp, ArrowDown, Trash2, Plus, Edit2, Check } from "lucide-react";

interface SectionEditorProps {
  section: CvSection;
  index: number;
  totalSections: number;
  onRenameSection: (newTitle: string) => void;
  onTogglePrivacy: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onRemoveSection: () => void;
  onAddEntry: () => void;
  onUpdateEntryField: (
    entryId: string,
    fieldName: keyof Omit<CvEntry, "id">,
    value?: string,
    isPrivate?: PrivacyUpdate
  ) => void;
  onRemoveEntry: (entryId: string) => void;
  onReorderEntry: (entryId: string, direction: "up" | "down") => void;
}

export function SectionEditor({
  section,
  index,
  totalSections,
  onRenameSection,
  onTogglePrivacy,
  onMoveUp,
  onMoveDown,
  onRemoveSection,
  onAddEntry,
  onUpdateEntryField,
  onRemoveEntry,
  onReorderEntry,
}: SectionEditorProps) {
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(section.title);

  const handleTitleSubmit = () => {
    if (titleDraft.trim()) {
      onRenameSection(titleDraft.trim());
    }
    setIsEditingTitle(false);
  };

  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4 transition-colors">
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2 flex-1 min-w-[200px]">
          {isEditingTitle ? (
            <div className="flex items-center gap-1.5 flex-1">
              <input
                type="text"
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleTitleSubmit()}
                autoFocus
                className="px-2.5 py-1 text-sm font-semibold rounded-lg border border-blue-500 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleTitleSubmit}
                className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/60 rounded-lg"
              >
                <Check className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {section.title}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setTitleDraft(section.title);
                  setIsEditingTitle(true);
                }}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded"
                title="Rename section"
                aria-label={`Rename ${section.title}`}
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Action Controls for Section */}
        <div className="flex items-center gap-2">
          {/* Section Privacy Toggle */}
          <div className="flex items-center gap-1">
            <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium hidden sm:inline">Section Privacy:</span>
            <PrivacyToggle
              isPrivate={section.isPrivate}
              onToggle={onTogglePrivacy}
              label={`${section.title} section`}
            />
          </div>

          <div className="flex items-center border-l border-slate-200 dark:border-slate-800 pl-2 gap-0.5">
            <button
              type="button"
              onClick={onMoveUp}
              disabled={index === 0}
              className="p-1.5 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 disabled:opacity-30 disabled:pointer-events-none rounded transition"
              title="Move section up"
              aria-label={`Move ${section.title} up`}
            >
              <ArrowUp className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onMoveDown}
              disabled={index === totalSections - 1}
              className="p-1.5 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 disabled:opacity-30 disabled:pointer-events-none rounded transition"
              title="Move section down"
              aria-label={`Move ${section.title} down`}
            >
              <ArrowDown className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onRemoveSection}
              className="p-1.5 text-slate-400 hover:text-rose-500 rounded transition ml-1"
              title="Delete section"
              aria-label={`Delete section ${section.title}`}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {section.isPrivate && (
        <div className="p-2.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-xl text-xs text-amber-800 dark:text-amber-300">
          This entire section is marked <strong>Private</strong>. In AI-powered features, it will be masked as a single placeholder. In your printed PDF, all details remain intact.
        </div>
      )}

      {/* List of Entries */}
      <div className="space-y-3">
        {section.entries.length === 0 ? (
          <p className="text-xs text-slate-400 dark:text-slate-500 italic py-2">
            No entries in this section. Click below to add one.
          </p>
        ) : (
          section.entries.map((entry, eIdx) => (
            <EntryEditor
              key={entry.id}
              entry={entry}
              sectionType={section.type}
              index={eIdx}
              totalEntries={section.entries.length}
              onUpdateField={(fieldName, val, isPriv) =>
                onUpdateEntryField(entry.id, fieldName, val, isPriv)
              }
              onRemove={() => onRemoveEntry(entry.id)}
              onMoveUp={() => onReorderEntry(entry.id, "up")}
              onMoveDown={() => onReorderEntry(entry.id, "down")}
            />
          ))
        )}
      </div>

      {/* Add Entry Button */}
      <div className="pt-1">
        <button
          type="button"
          onClick={onAddEntry}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/60 border border-blue-200 dark:border-blue-900 rounded-xl transition"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Entry</span>
        </button>
      </div>
    </section>
  );
}
