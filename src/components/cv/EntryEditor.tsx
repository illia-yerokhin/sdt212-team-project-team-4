"use client";

import React from "react";
import { CvEntry, PrivacyUpdate, SectionType } from "@/lib/cv/schema";
import { PrivacyToggle } from "./PrivacyToggle";
import { ArrowUp, ArrowDown, Trash2 } from "lucide-react";

interface EntryEditorProps {
  entry: CvEntry;
  sectionType: SectionType;
  index: number;
  totalEntries: number;
  onUpdateField: (fieldName: keyof Omit<CvEntry, "id">, value?: string, isPrivate?: PrivacyUpdate) => void;
  onRemove: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}

export function EntryEditor({
  entry,
  sectionType,
  index,
  totalEntries,
  onUpdateField,
  onRemove,
  onMoveUp,
  onMoveDown,
}: EntryEditorProps) {
  // Tailor labels based on section type
  const getFieldLabels = () => {
    switch (sectionType) {
      case "work_experience":
        return {
          title: "Job Title / Role",
          org: "Employer / Company",
          desc: "Responsibilities & Achievements",
        };
      case "education":
        return {
          title: "Degree / Course Title",
          org: "University / Institution",
          desc: "Topics, Thesis & Key Learnings",
        };
      case "skills":
        return {
          title: "Skill Group / Category",
          org: "Proficiency Level",
          desc: "Key Tools, Frameworks, Certifications",
        };
      case "awards":
        return {
          title: "Award / Certification Name",
          org: "Issuing Organization",
          desc: "Details & Criteria",
        };
      default:
        return {
          title: "Title / Name",
          org: "Organization / Context",
          desc: "Description / Notes",
        };
    }
  };

  const labels = getFieldLabels();

  return (
    <div className="bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3 transition-colors">
      {/* Top Header of Entry */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-200/80 dark:border-slate-800">
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
          Entry #{index + 1}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onMoveUp}
            disabled={index === 0}
            className="p-1 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 disabled:opacity-30 disabled:pointer-events-none rounded transition"
            title="Move entry up"
            aria-label="Move entry up"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onMoveDown}
            disabled={index === totalEntries - 1}
            className="p-1 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 disabled:opacity-30 disabled:pointer-events-none rounded transition"
            title="Move entry down"
            aria-label="Move entry down"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onRemove}
            className="p-1 text-slate-400 hover:text-rose-500 rounded transition ml-1"
            title="Delete entry"
            aria-label={`Delete entry ${index + 1}`}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Title & Organization */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
              {labels.title}
            </label>
            <PrivacyToggle
              isPrivate={entry.title.isPrivate}
              onToggle={() => onUpdateField("title", undefined, (current) => !current)}
              label={labels.title}
            />
          </div>
          <input
            type="text"
            value={entry.title.value}
            onChange={(e) => onUpdateField("title", e.target.value)}
            placeholder={`e.g. ${sectionType === "work_experience" ? "Frontend Engineer" : "Bachelor of Computer Science"}`}
            className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {entry.organization && (
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                {labels.org}
              </label>
              <PrivacyToggle
                isPrivate={entry.organization.isPrivate}
                onToggle={() => onUpdateField("organization", undefined, (current) => !current)}
                label={labels.org}
              />
            </div>
            <input
              type="text"
              value={entry.organization.value}
              onChange={(e) => onUpdateField("organization", e.target.value)}
              placeholder={`e.g. ${sectionType === "work_experience" ? "Microsoft" : "Kyiv Polytechnic Institute"}`}
              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        )}
      </div>

      {/* Dates & Location */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {entry.startDate && (
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Start Date</label>
              <PrivacyToggle
                isPrivate={entry.startDate.isPrivate}
                onToggle={() => onUpdateField("startDate", undefined, (current) => !current)}
                label="Start Date"
              />
            </div>
            <input
              type="text"
              value={entry.startDate.value}
              onChange={(e) => onUpdateField("startDate", e.target.value)}
              placeholder="e.g. 09/2021"
              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        )}

        {entry.endDate && (
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">End Date</label>
              <PrivacyToggle
                isPrivate={entry.endDate.isPrivate}
                onToggle={() => onUpdateField("endDate", undefined, (current) => !current)}
                label="End Date"
              />
            </div>
            <input
              type="text"
              value={entry.endDate.value}
              onChange={(e) => onUpdateField("endDate", e.target.value)}
              placeholder="e.g. Present"
              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        )}

        {entry.location && (
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Location</label>
              <PrivacyToggle
                isPrivate={entry.location.isPrivate}
                onToggle={() => onUpdateField("location", undefined, (current) => !current)}
                label="Location"
              />
            </div>
            <input
              type="text"
              value={entry.location.value}
              onChange={(e) => onUpdateField("location", e.target.value)}
              placeholder="e.g. Kyiv, Ukraine"
              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        )}
      </div>

      {/* Description */}
      {entry.description && (
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">{labels.desc}</label>
            <PrivacyToggle
              isPrivate={entry.description.isPrivate}
              onToggle={() => onUpdateField("description", undefined, (current) => !current)}
              label={labels.desc}
            />
          </div>
          <textarea
            rows={2}
            value={entry.description.value}
            onChange={(e) => onUpdateField("description", e.target.value)}
            placeholder="Key responsibilities, achievements, technologies used..."
            className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      )}
    </div>
  );
}
