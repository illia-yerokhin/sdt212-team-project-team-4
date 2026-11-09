"use client";

import React from "react";
import { PersonalInfo, PrivacyUpdate } from "@/lib/cv/schema";
import { PrivacyToggle } from "./PrivacyToggle";
import { Plus, Trash2, User, AlertCircle } from "lucide-react";

interface PersonalInfoFormProps {
  personalInfo: PersonalInfo;
  onUpdateField: (field: keyof Omit<PersonalInfo, "links">, value?: string, isPrivate?: PrivacyUpdate) => void;
  onAddLink: (value: string, isPrivate: boolean) => void;
  onUpdateLink: (index: number, value?: string, isPrivate?: PrivacyUpdate) => void;
  onRemoveLink: (index: number) => void;
}

export function PersonalInfoForm({
  personalInfo,
  onUpdateField,
  onAddLink,
  onUpdateLink,
  onRemoveLink,
}: PersonalInfoFormProps) {
  const isNameEmpty = !personalInfo.fullName.value.trim();

  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4 transition-colors">
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 rounded-xl">
            <User className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Personal Information
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Mandatory section. Personal fields are private by default.
            </p>
          </div>
        </div>
      </div>

      {/* Full Name (Mandatory) */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label htmlFor="cv_fullName" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Full Name <span className="text-rose-500">*</span>
          </label>
          <PrivacyToggle
            isPrivate={personalInfo.fullName.isPrivate}
            onToggle={() => onUpdateField("fullName", undefined, (current) => !current)}
            label="Full name"
          />
        </div>
        <input
          id="cv_fullName"
          type="text"
          value={personalInfo.fullName.value}
          onChange={(e) => onUpdateField("fullName", e.target.value)}
          placeholder="e.g. Jane Doe"
          className={`w-full px-3.5 py-2 text-sm rounded-xl border bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition ${
            isNameEmpty
              ? "border-rose-300 dark:border-rose-800 focus:ring-rose-500"
              : "border-slate-300 dark:border-slate-700"
          }`}
        />
        {isNameEmpty && (
          <div className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400">
            <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
            <span>Full name is required. PDF export remains disabled until provided.</span>
          </div>
        )}
      </div>

      {/* Email & Phone */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="cv_email" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Email
            </label>
            <PrivacyToggle
              isPrivate={personalInfo.email.isPrivate}
              onToggle={() => onUpdateField("email", undefined, (current) => !current)}
              label="Email"
            />
          </div>
          <input
            id="cv_email"
            type="email"
            value={personalInfo.email.value}
            onChange={(e) => onUpdateField("email", e.target.value)}
            placeholder="e.g. jane.doe@example.com"
            className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="cv_phone" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Phone Number
            </label>
            <PrivacyToggle
              isPrivate={personalInfo.phone.isPrivate}
              onToggle={() => onUpdateField("phone", undefined, (current) => !current)}
              label="Phone number"
            />
          </div>
          <input
            id="cv_phone"
            type="tel"
            value={personalInfo.phone.value}
            onChange={(e) => onUpdateField("phone", e.target.value)}
            placeholder="e.g. +380 50 123 4567"
            className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* City & Country */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="cv_city" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              City
            </label>
            <PrivacyToggle
              isPrivate={personalInfo.city.isPrivate}
              onToggle={() => onUpdateField("city", undefined, (current) => !current)}
              label="City"
            />
          </div>
          <input
            id="cv_city"
            type="text"
            value={personalInfo.city.value}
            onChange={(e) => onUpdateField("city", e.target.value)}
            placeholder="e.g. Kyiv"
            className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="cv_country" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Country
            </label>
            <PrivacyToggle
              isPrivate={personalInfo.country.isPrivate}
              onToggle={() => onUpdateField("country", undefined, (current) => !current)}
              label="Country"
            />
          </div>
          <input
            id="cv_country"
            type="text"
            value={personalInfo.country.value}
            onChange={(e) => onUpdateField("country", e.target.value)}
            placeholder="e.g. Ukraine"
            className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Links (e.g. LinkedIn, GitHub, Portfolio) */}
      <div className="space-y-2 pt-1">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Websites & Profiles
          </span>
          <button
            type="button"
            onClick={() => onAddLink("", false)}
            className="inline-flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 hover:underline font-medium"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Link</span>
          </button>
        </div>

        {personalInfo.links.length === 0 ? (
          <p className="text-xs text-slate-400 dark:text-slate-500 italic">No links added yet.</p>
        ) : (
          personalInfo.links.map((link, idx) => (
            <div key={link.id} className="flex items-center gap-2">
              <input
                type="url"
                value={link.value}
                onChange={(e) => onUpdateLink(idx, e.target.value)}
                placeholder="https://linkedin.com/in/username"
                className="flex-1 px-3 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
              />
              <PrivacyToggle
                isPrivate={link.isPrivate}
                onToggle={() => onUpdateLink(idx, undefined, (current) => !current)}
                label={`Link ${idx + 1}`}
              />
              <button
                type="button"
                onClick={() => onRemoveLink(idx)}
                className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg transition"
                title="Remove link"
                aria-label={`Remove link ${idx + 1}`}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))
        )}
      </div>

      {/* Professional Summary */}
      <div className="space-y-1.5 pt-1">
        <div className="flex items-center justify-between">
          <label htmlFor="cv_summary" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Professional Summary
          </label>
          <PrivacyToggle
            isPrivate={personalInfo.summary.isPrivate}
            onToggle={() => onUpdateField("summary", undefined, (current) => !current)}
            label="Summary"
          />
        </div>
        <textarea
          id="cv_summary"
          rows={3}
          value={personalInfo.summary.value}
          onChange={(e) => onUpdateField("summary", e.target.value)}
          placeholder="Brief overview of your experience, key strengths, and career objectives..."
          className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>
    </section>
  );
}
