"use client";

import React, { useState } from "react";
import { PrivacyUpdate, Profile, SectionType } from "@/lib/cv/schema";
import { PersonalInfoForm } from "./PersonalInfoForm";
import { SectionEditor } from "./SectionEditor";
import { Plus, Briefcase, GraduationCap, Award, Wrench, FolderPlus } from "lucide-react";

interface CvEditorProps {
  profile: Profile;
  onUpdatePersonalInfo: (field: any, val?: string, isPriv?: PrivacyUpdate) => void;
  onAddLink: (val: string, isPriv: boolean) => void;
  onUpdateLink: (idx: number, val?: string, isPriv?: PrivacyUpdate) => void;
  onRemoveLink: (idx: number) => void;
  onAddSection: (type: SectionType, customTitle?: string) => void;
  onRemoveSection: (id: string) => void;
  onRenameSection: (id: string, title: string) => void;
  onToggleSectionPrivacy: (id: string) => void;
  onReorderSection: (id: string, dir: "up" | "down") => void;
  onAddEntry: (secId: string) => void;
  onUpdateEntryField: (secId: string, entryId: string, field: any, val?: string, isPriv?: PrivacyUpdate) => void;
  onRemoveEntry: (secId: string, entryId: string) => void;
  onReorderEntry: (secId: string, entryId: string, dir: "up" | "down") => void;
}

export function CvEditor({
  profile,
  onUpdatePersonalInfo,
  onAddLink,
  onUpdateLink,
  onRemoveLink,
  onAddSection,
  onRemoveSection,
  onRenameSection,
  onToggleSectionPrivacy,
  onReorderSection,
  onAddEntry,
  onUpdateEntryField,
  onRemoveEntry,
  onReorderEntry,
}: CvEditorProps) {
  const [customTitle, setCustomTitle] = useState("");
  const [isAddingCustom, setIsAddingCustom] = useState(false);

  const handleAddCustom = () => {
    if (customTitle.trim()) {
      onAddSection("custom", customTitle.trim());
      setCustomTitle("");
      setIsAddingCustom(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Mandatory Personal Info Form */}
      <PersonalInfoForm
        personalInfo={profile.personalInfo}
        onUpdateField={onUpdatePersonalInfo}
        onAddLink={onAddLink}
        onUpdateLink={onUpdateLink}
        onRemoveLink={onRemoveLink}
      />

      {/* Sections List */}
      <div className="space-y-6">
        {profile.sections.map((section, sIdx) => (
          <SectionEditor
            key={section.id}
            section={section}
            index={sIdx}
            totalSections={profile.sections.length}
            onRenameSection={(newTitle) => onRenameSection(section.id, newTitle)}
            onTogglePrivacy={() => onToggleSectionPrivacy(section.id)}
            onMoveUp={() => onReorderSection(section.id, "up")}
            onMoveDown={() => onReorderSection(section.id, "down")}
            onRemoveSection={() => onRemoveSection(section.id)}
            onAddEntry={() => onAddEntry(section.id)}
            onUpdateEntryField={(entryId, fieldName, val, isPriv) =>
              onUpdateEntryField(section.id, entryId, fieldName, val, isPriv)
            }
            onRemoveEntry={(entryId) => onRemoveEntry(section.id, entryId)}
            onReorderEntry={(entryId, dir) => onReorderEntry(section.id, entryId, dir)}
          />
        ))}
      </div>

      {/* Add Section Controls */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-3 transition-colors">
        <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
          Add New Section
        </h3>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onAddSection("work_experience")}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-xl transition"
          >
            <Briefcase className="w-3.5 h-3.5 text-blue-500" />
            <span>+ Work Experience</span>
          </button>
          <button
            type="button"
            onClick={() => onAddSection("education")}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-xl transition"
          >
            <GraduationCap className="w-3.5 h-3.5 text-indigo-500" />
            <span>+ Education</span>
          </button>
          <button
            type="button"
            onClick={() => onAddSection("skills")}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-xl transition"
          >
            <Wrench className="w-3.5 h-3.5 text-emerald-500" />
            <span>+ Skills & Languages</span>
          </button>
          <button
            type="button"
            onClick={() => onAddSection("awards")}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-xl transition"
          >
            <Award className="w-3.5 h-3.5 text-amber-500" />
            <span>+ Awards & Certs</span>
          </button>
          <button
            type="button"
            onClick={() => setIsAddingCustom(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-xl transition"
          >
            <FolderPlus className="w-3.5 h-3.5 text-purple-500" />
            <span>+ Custom Section</span>
          </button>
        </div>

        {isAddingCustom && (
          <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 mt-2">
            <input
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAddCustom()}
              placeholder="e.g. Volunteering, Publications, Projects"
              autoFocus
              className="flex-1 px-3 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="button"
              onClick={handleAddCustom}
              disabled={!customTitle.trim()}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-medium rounded-xl transition"
            >
              Add
            </button>
            <button
              type="button"
              onClick={() => {
                setIsAddingCustom(false);
                setCustomTitle("");
              }}
              className="px-2 py-1.5 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 text-xs"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
